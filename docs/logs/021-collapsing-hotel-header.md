# 021 — Collapsing hotel header

`hotel/[hotelId].tsx` now opens with a hero (icon tile + large title) above the
map. Scrolling blurs and fades the icon, then crossfades the big title into a
small title in the native header.

## What changed

- `src/components/HotelHero.tsx` (new): icon tile (`SymbolView`, sf/md pair like
  `NativeTabs`) with an animated `expo-blur` `BlurView` on top, plus the 32pt
  title. Driven by a `scrollY` shared value.
- `[hotelId].tsx`: `ScrollView` → `Animated.ScrollView` with
  `useAnimatedScrollHandler`; `headerTransparent`, and `headerTitle` /
  `headerBackground` are `Animated` views whose opacity goes 0→1 between 90 and
  130px of scroll.
- `HotelDetails.tsx`: dropped the name line (the hero shows it).
- `expo-blur` added — **native module**, needs `bun run ios` (prebuild) again.

## Non-obvious

- The back button is untouched: the header stays native, only transparent.
- `useScrollOffset(ref)` isn't used because the screen renders a spinner first,
  so the ref is unset on the first render. A scroll handler has no such issue.
- Header fade range (90–130px) is tied to the hero layout (16 padding + 64 icon
  + 12 gap + title line). Change the hero spacing → retune `HEADER_FADE_*`.
- **No Unistyles `styles.*` on `Animated.*` components.** With Unistyles 3.3 +
  Reanimated 4.5 it throws `Invalid value for "unistyles_…": an empty object is
  not a valid style value`. The animated views (icon tile, ScrollView, header
  title/background) use inline styles with theme values from `useUnistyles()`,
  same as `CarouselItem`/`ImagesSlider`.
- `useHeaderHeight` comes from `expo-router/react-navigation`.
- Not done: the shrinking-title variant (one title scaled into the header).
  This is the simpler crossfade version.
