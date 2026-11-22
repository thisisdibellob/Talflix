import React, { useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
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
  const [scrollX] = useState(() => new Animated.Value(0));
  const bannerWidth = Math.round(width * BANNER_WIDTH_RATIO);
  const sidePadding = (width - bannerWidth) / 2;
  const snapInterval = bannerWidth + BANNER_GAP;

  if (maps.length === 0) {
    return null;
  }

  return (
    <Animated.ScrollView
      horizontal
      scrollEnabled={maps.length > 1}
      showsHorizontalScrollIndicator={false}
      snapToInterval={snapInterval}
      disableIntervalMomentum
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: true },
      )}
      style={styles.carousel}
      contentContainerStyle={[styles.track, { paddingHorizontal: sidePadding }]}
    >
      {maps.map((map, index) => {
        const inputRange = [index - 1, index, index + 1].map(
          position => position * snapInterval,
        );

        return (
          <Animated.View
            key={`${map.uuid}-${index}`}
            style={{
              width: bannerWidth,
              transform: [
                {
                  scale: scrollX.interpolate({
                    inputRange,
                    outputRange: [SIDE_BANNER_SCALE, 1, SIDE_BANNER_SCALE],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <BannerImage map={map} onPress={onPress} />
          </Animated.View>
        );
      })}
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
