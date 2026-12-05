import BottomSheet from "@gorhom/bottom-sheet";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet as RNStyleSheet,
  Pressable,
  Text,
  View,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import {
  useCreateBooking,
  useCurrentBookingsByHotel,
} from "@/api/hooks/useBookings";
import { useHotel, useHotelsInBounds } from "@/api/hooks/useHotels";
import { HotelBookingSheet } from "@/components/HotelBookingSheet";
import { HotelDetails } from "@/components/HotelDetails";
import { HotelHero } from "@/components/HotelHero";
import { HotelMap } from "@/components/HotelMap";
import { ErrorText } from "@/components/ui/ErrorText";
import useDateRangeSelection from "@/hooks/useDateRangeSelection";
import { useSessionUser } from "@/hooks/useSessionUser";
import { bboxAround, type Bounds } from "@/utils/geo";
import { scheduleBookingConfirmedNotification } from "@/utils/notifications";

// Scroll range (px) over which the small header title and background fade in.
// The big hero title starts to slide under the header at ~90px and is fully
// hidden by ~130px (hero padding + icon + gap + one title line).
const HEADER_FADE_START = 90;
const HEADER_FADE_END = 130;

export default function HotelScreen() {
  const { hotelId } = useLocalSearchParams<{ hotelId?: string }>();
  const { data: hotel, isLoading, isError } = useHotel(hotelId);
  const { data: bookings } = useCurrentBookingsByHotel(hotelId);
  const router = useRouter();
  const user = useSessionUser();

  // Seed the map with a bbox around the hotel (nearby behaviour, matches
  // web); once the user pans, the viewport they chose takes over.
  const [viewportBounds, setViewportBounds] = useState<Bounds | null>(null);
  const bounds = viewportBounds ?? (hotel ? bboxAround(hotel.geo, 25) : null);
  const { hotels: nearby } = useHotelsInBounds(bounds);
  // Guarantee the selected hotel is present even if the bbox/cap dropped it.
  const mapHotels = !hotel
    ? []
    : nearby.some((h) => h.id === hotel.id)
      ? nearby
      : [hotel, ...nearby];

  const insets = useSafeAreaInsets();
  const { theme } = useUnistyles();
  const headerHeight = useHeaderHeight();
  const bottomSheetRef = useRef<BottomSheet>(null);

  const {
    markedDates,
    selectedRange,
    handleDayPress,
    // resetSelection
  } = useDateRangeSelection({
    bookings,
    onRangeComplete: () => bottomSheetRef.current?.close(),
  });

  const {
    mutate: book,
    isPending: isBooking,
    // isSuccess: isBooked,
    error: bookingError,
  } = useCreateBooking(hotelId);

  const handleBooking = () => {
    if (!hotel || !selectedRange.start || !selectedRange.end) {
      return;
    }
    if (!user) {
      router.push({
        pathname: "/(auth)/login",
        params: {
          redirectTo: `/hotel/${hotel.id}`,
        },
      });
      return;
    }
    book(
      {
        hotelId: hotel.id,
        checkIn: selectedRange.start,
        checkOut: selectedRange.end,
        // TODO booking form with these fields is still to be done
        guestEmail: "test@test.com", // we need valid email on the backend
        guestFirstName: "John",
        guestLastName: "Doe",
      },
      {
        onSuccess: (data) => {
          // resetSelection(); // used if we do not redirect but display success message. keep for now as ref.
          bottomSheetRef.current?.close();
          scheduleBookingConfirmedNotification(data.id);
          router.push({
            pathname: "/bookings",
            params: { newBookingId: data.id },
          });
        },
      },
    );
  };

  // Plain scroll handler rather than useScrollOffset(ref): this screen
  // renders a spinner first, so the ScrollView ref isn't set on first render.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  const headerFadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [HEADER_FADE_START, HEADER_FADE_END],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (isError || !hotel) {
    return (
      <View style={styles.center}>
        <Text>Couldn&apos;t load hotel.</Text>
      </View>
    );
  }

  return (
    <View style={styles.flexView}>
      <Stack.Screen
        options={{
          title: hotel.name,
          headerTransparent: true,
          // Small title + background fade in once the hero title has scrolled
          // away; the native back button stays visible throughout.
          headerTitle: () => (
            <Animated.Text
              numberOfLines={1}
              style={[
                {
                  fontSize: 17,
                  fontWeight: "600",
                  color: theme.colors.text,
                  maxWidth: 220,
                },
                headerFadeStyle,
              ]}
            >
              {hotel.name}
            </Animated.Text>
          ),
          headerBackground: () => (
            <Animated.View
              style={[
                RNStyleSheet.absoluteFill,
                {
                  backgroundColor: theme.colors.background,
                  borderBottomWidth: RNStyleSheet.hairlineWidth,
                  borderBottomColor: theme.colors.border,
                },
                headerFadeStyle,
              ]}
            />
          ),
        }}
      />
      <Animated.ScrollView
        style={{ flex: 1 }}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <HotelHero
          name={hotel.name}
          scrollY={scrollY}
          topInset={headerHeight}
        />
        <View style={styles.mapContainer}>
          <HotelMap
            hotels={mapHotels}
            selectedHotelId={hotelId}
            onBoundsChange={setViewportBounds}
          />
        </View>

        <HotelDetails
          hotel={hotel}
          bottomSheetRef={bottomSheetRef}
          selectedRange={selectedRange}
        />
      </Animated.ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom }]}>
        {bookingError && <ErrorText message={bookingError.message} />}
        <Pressable
          testID="book-button"
          disabled={!selectedRange.start || !selectedRange.end || isBooking}
          onPress={handleBooking}
          style={({ pressed }) => [
            styles.bookButton,
            (!selectedRange.start || !selectedRange.end || isBooking) &&
              styles.bookButtonDisabled,
            pressed && styles.bookButtonPressed,
          ]}
        >
          <Text style={styles.bookButtonText}>
            {isBooking ? "Booking…" : "Book"}
          </Text>
        </Pressable>
      </View>

      <HotelBookingSheet
        bottomSheetRef={bottomSheetRef}
        markedDates={markedDates}
        onDayPress={handleDayPress}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  flexView: {
    flex: 1,
    // borderWidth: 1,
    // borderColor: "tomato",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mapContainer: {
    height: Dimensions.get("window").height * 0.35,
  },
  bottomBar: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    gap: 8,
  },
  bookButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bookButtonPressed: {
    backgroundColor: theme.colors.primaryPressed,
  },
  bookButtonDisabled: {
    backgroundColor: theme.colors.primaryDisabled,
  },
  bookButtonText: {
    color: theme.colors.onPrimary,
    fontSize: 17,
    fontWeight: "600",
  },
}));
