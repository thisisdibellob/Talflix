import React, { useMemo, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { RemoteImage } from '../../../components/RemoteImage';
import { colors } from '../../../constants/theme';

/** 이미지 아래쪽을 화면 배경색으로 자연스럽게 잇는다. */
function BottomFade() {
  return (
    <View style={styles.fade} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="imageFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#imageFade)" />
      </Svg>
    </View>
  );
}

const DOT_SIZE = 6;
const WORM_SIZE = 8;
const DOT_PITCH = 16;

/** 한 장을 넘기는 동안 앞머리는 처음 62%, 꼬리는 마지막 62% 구간에서 움직인다. */
const WORM_TRAVEL = 0.62;
const WORM_STEPS = 10;

function smoothStep(value: number) {
  const x = Math.min(Math.max(value, 0), 1);
  return x * x * (3 - 2 * x);
}

/** 스크롤 위치에 따른 앞머리와 꼬리의 x좌표. */
function wormEnds(
  scrollX: Animated.Value,
  pageWidth: number,
  pageCount: number,
) {
  const inputRange: number[] = [];
  const head: number[] = [];
  const tail: number[] = [];
  // 보간에는 두 점 이상이 필요하므로 한 장뿐이어도 한 구간을 만든다.
  const lastStep = Math.max(pageCount - 1, 1) * WORM_STEPS;
  for (let step = 0; step <= lastStep; step += 1) {
    const page = Math.floor(step / WORM_STEPS);
    const progress = (step % WORM_STEPS) / WORM_STEPS;
    inputRange.push((step / WORM_STEPS) * pageWidth);
    head.push((page + smoothStep(progress / WORM_TRAVEL)) * DOT_PITCH);
    tail.push(
      (page + smoothStep((progress - (1 - WORM_TRAVEL)) / WORM_TRAVEL)) *
        DOT_PITCH,
    );
  }

  const interpolate = (outputRange: number[]) =>
    scrollX.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  return { head: interpolate(head), tail: interpolate(tail) };
}

/**
 * 스크롤 위치를 따라 다음 점까지 늘어났다가 줄어드는(Worm) 페이지 표시 점.
 * 네이티브 드라이버를 쓰려고 폭을 바꾸는 대신 양 끝의 원과 그 사이를 잇는 막대를 움직인다.
 */
function WormDots({
  count,
  scrollX,
  pageWidth,
}: {
  count: number;
  scrollX: Animated.Value;
  pageWidth: number;
}) {
  const { head, tail, center, stretch } = useMemo(() => {
    const ends = wormEnds(scrollX, pageWidth, count);
    return {
      ...ends,
      center: Animated.divide(Animated.add(ends.head, ends.tail), 2),
      stretch: Animated.divide(
        Animated.subtract(ends.head, ends.tail),
        DOT_PITCH,
      ),
    };
  }, [count, pageWidth, scrollX]);

  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.dotSlot}>
          <View style={styles.dot} />
        </View>
      ))}
      {count > 0 && (
        <>
          <Animated.View
            style={[
              styles.wormBody,
              { transform: [{ translateX: center }, { scaleX: stretch }] },
            ]}
          />
          <Animated.View
            style={[styles.wormEnd, { transform: [{ translateX: tail }] }]}
          />
          <Animated.View
            style={[styles.wormEnd, { transform: [{ translateX: head }] }]}
          />
        </>
      )}
    </View>
  );
}

/** 맵 스크린샷을 한 장씩 넘겨 보는 캐러셀과 페이지 표시 점. */
export function ImageCarousel({ imageUrls }: { imageUrls: string[] }) {
  const { width } = useWindowDimensions();
  const scrollX = useRef(new Animated.Value(0)).current;
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
      }),
    [scrollX],
  );

  return (
    <>
      <View>
        {imageUrls.length === 0 ? (
          <View style={[styles.slot, { width }]}>
            <Text style={styles.errorText}>이미지를 불러올 수 없습니다.</Text>
          </View>
        ) : (
          <Animated.FlatList
            horizontal
            pagingEnabled
            data={imageUrls}
            initialNumToRender={2}
            maxToRenderPerBatch={1}
            windowSize={3}
            keyExtractor={(item, index) => `${item}-${index}`}
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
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
        {imageUrls.length > 0 && <BottomFade />}
      </View>

      <WormDots count={imageUrls.length} scrollX={scrollX} pageWidth={width} />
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
  fade: { position: 'absolute', left: 0, right: 0, bottom: -1, height: '45%' },
  dots: {
    height: WORM_SIZE,
    marginTop: 9,
    marginBottom: 17,
    flexDirection: 'row',
    alignSelf: 'center',
  },
  dotSlot: {
    width: DOT_PITCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: '#5C5C63',
  },
  wormEnd: {
    position: 'absolute',
    left: (DOT_PITCH - WORM_SIZE) / 2,
    width: WORM_SIZE,
    height: WORM_SIZE,
    borderRadius: WORM_SIZE / 2,
    backgroundColor: colors.white,
  },
  wormBody: {
    position: 'absolute',
    left: 0,
    width: DOT_PITCH,
    height: WORM_SIZE,
    backgroundColor: colors.white,
  },
});
