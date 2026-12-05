import { BlurView } from "expo-blur";
import { SymbolView } from "expo-symbols";
import { StyleSheet as RNStyleSheet, Text, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from "react-native-reanimated";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

/** Scroll distance (px) over which the icon blurs and fades out. */
export const ICON_FADE_END = 80;

export function HotelHero({
  name,
  scrollY,
  topInset,
}: {
  name: string;
  scrollY: SharedValue<number>;
  /** Space reserved for the transparent header above the hero. */
  topInset: number;
}) {
  const { theme } = useUnistyles();

  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, ICON_FADE_END],
      [1, 0],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(
          scrollY.value,
          [0, ICON_FADE_END],
          [1, 0.85],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const blurProps = useAnimatedProps(() => ({
    intensity: interpolate(
      scrollY.value,
      [0, ICON_FADE_END],
      [0, 80],
      Extrapolation.CLAMP,
    ),
  }));

  // The Animated.* views below use plain inline styles on purpose: Unistyles
  // `styles.*` objects make Reanimated throw ("empty object is not a valid
  // style value").
  return (
    <View style={[styles.container, { paddingTop: topInset + 16 }]}>
      <Animated.View
        style={[
          {
            width: 64,
            height: 64,
            borderRadius: 16,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme.colors.surface,
          },
          iconStyle,
        ]}
      >
        <SymbolView
          name={{ ios: "bed.double.fill", android: "hotel" }}
          size={34}
          tintColor={theme.colors.primary}
        />
        <AnimatedBlurView
          animatedProps={blurProps}
          tint="default"
          style={RNStyleSheet.absoluteFill}
        />
      </Animated.View>
      <Text style={styles.title}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: theme.colors.text,
  },
}));
