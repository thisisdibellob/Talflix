import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';
import { colors } from '../../constants/theme';
import type { SimpleMapInfo } from '../../services/content/contentService';

const BANNER_WIDTH_RATIO = 0.83;
const BANNER_GAP = 8;
const SIDE_BANNER_SCALE = 0.92;

type Props = {
  maps: SimpleMapInfo[];
  onPress: (map: SimpleMapInfo) => void;
};

export function HomeBannerCarousel({ maps, onPress }: Props) {
  const { width } = useWindowDimensions();
  const bannerWidth = Math.round(width * BANNER_WIDTH_RATIO);
  const sidePadding = (width - bannerWidth) / 2;
  const snapInterval = bannerWidth + BANNER_GAP;
  const canLoop = maps.length > 1;
  const middleStart = canLoop ? maps.length : 0;
  const initialOffset = useMemo(
    () => ({ x: middleStart * snapInterval, y: 0 }),
    [middleStart, snapInterval],
  );
  const [scrollX] = useState(() => new Animated.Value(initialOffset.x));
  const carouselRef = useRef<ScrollView>(null);
  const banners = canLoop ? [...maps, ...maps, ...maps] : maps;
  const bannerCount = maps.length;
  const bannerScales = useMemo(() => {
    if (!canLoop) {
      return [1];
    }

    const cycleWidth = bannerCount * snapInterval;
    const inputRange = Array.from(
      { length: bannerCount + 1 },
      (_, index) => index * snapInterval,
    );
    const outputRange = inputRange.map(offset =>
      offset === 0 || offset === cycleWidth ? 1 : SIDE_BANNER_SCALE,
    );

    // Copies of the same banner share their scale across scroll position resets.
    return inputRange.slice(0, -1).map(offset =>
      Animated.modulo(
        Animated.subtract(scrollX, offset),
        cycleWidth,
      ).interpolate({
        inputRange,
        outputRange,
      }),
    );
  }, [bannerCount, canLoop, scrollX, snapInterval]);

  const continueLoop = ({
    nativeEvent,
  }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { x } = nativeEvent.contentOffset;
    const index = Math.round(x / snapInterval);
    // Leave room to swipe past either end of the middle copy without resetting.
    if (!canLoop || (index > 1 && index < banners.length - 2)) {
      return;
    }

    // The surrounding copies show the same neighbors before and after this jump.
    const middleIndex =
      middleStart + (((index % bannerCount) + bannerCount) % bannerCount);
    carouselRef.current?.scrollTo({
      x: x + (middleIndex - index) * snapInterval,
      animated: false,
    });
  };

  return (
    <Animated.ScrollView
      ref={carouselRef}
      horizontal
      scrollEnabled={canLoop}
      contentOffset={initialOffset}
      showsHorizontalScrollIndicator={false}
      snapToInterval={snapInterval}
      disableIntervalMomentum
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: true },
      )}
      onMomentumScrollEnd={continueLoop}
      onScrollEndDrag={event => {
        const { contentOffset, targetContentOffset } = event.nativeEvent;
        // iOS can end a drag at its snap point without a momentum event.
        if (
          Platform.OS === 'ios' &&
          targetContentOffset &&
          Math.abs(targetContentOffset.x - contentOffset.x) < 1
        ) {
          continueLoop(event);
        }
      }}
      style={styles.carousel}
      contentContainerStyle={[styles.track, { paddingHorizontal: sidePadding }]}
    >
      {banners.map((map, index) => (
        <Animated.View
          key={`${map.uuid}-${index}`}
          style={{
            width: bannerWidth,
            transform: [{ scale: bannerScales[index % bannerCount] }],
          }}
        >
          <BannerImage map={map} onPress={onPress} />
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}

function BannerImage({
  map,
  onPress,
}: {
  map: SimpleMapInfo;
  onPress: Props['onPress'];
}) {
  const [failedUrl, setFailedUrl] = useState<string>();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={map.title}
      style={styles.banner}
      onPress={() => onPress(map)}
    >
      {map.thumbnailUrl && map.thumbnailUrl !== failedUrl ? (
        <Image
          source={{ uri: map.thumbnailUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailedUrl(map.thumbnailUrl)}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carousel: { marginTop: 20, marginBottom: 50 },
  track: { gap: BANNER_GAP },
  banner: {
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  image: { width: '100%', height: '100%' },
});
