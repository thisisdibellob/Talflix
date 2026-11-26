import React, { useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { RemoteImage } from '../../../components/RemoteImage';
import { colors } from '../../../constants/theme';

/** 맵 스크린샷을 한 장씩 넘겨 보는 캐러셀과 페이지 표시 점. */
export function ImageCarousel({ imageUrls }: { imageUrls: string[] }) {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <>
      {imageUrls.length === 0 ? (
        <View style={[styles.slot, { width }]}>
          <Text style={styles.errorText}>이미지를 불러올 수 없습니다.</Text>
        </View>
      ) : (
        <FlatList
          horizontal
          pagingEnabled
          data={imageUrls}
          initialNumToRender={2}
          maxToRenderPerBatch={1}
          windowSize={3}
          keyExtractor={(item, index) => `${item}-${index}`}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={({ nativeEvent }) => {
            const pageWidth = nativeEvent.layoutMeasurement.width;
            if (pageWidth <= 0) {
              return;
            }
            const nextIndex = Math.max(
              0,
              Math.min(
                Math.round(nativeEvent.contentOffset.x / pageWidth),
                imageUrls.length - 1,
              ),
            );
            setActiveIndex(nextIndex);

            // 다음 장을 미리 받아 넘길 때 빈 화면이 보이지 않게 한다.
            const nextImageUrl = imageUrls[nextIndex + 1];
            if (nextImageUrl) {
              Image.prefetch(nextImageUrl).catch(() => undefined);
            }
          }}
          renderItem={({ item }) => (
            <View style={[styles.slot, { width }]}>
              <RemoteImage uri={item} style={styles.image} />
            </View>
          )}
        />
      )}

      <View style={styles.dots}>
        {imageUrls.map((_, index) => (
          <View
            key={index}
            style={[styles.dot, index === activeIndex && styles.activeDot]}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  slot: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  errorText: { color: colors.secondaryText, fontSize: 13 },
  dots: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surface,
  },
  activeDot: { backgroundColor: colors.muted },
});
