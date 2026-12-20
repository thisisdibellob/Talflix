import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { cancelScale, useToggleProgress } from './reactionAnimation';

const DURATION = 490;
const ICON_SIZE = 33;

/** 찜하면 +가 돌며 사라지고 ✓가 튕기며 나타나는 아이콘. */
export function FavoriteIcon({ favorite }: { favorite: boolean }) {
  const progress = useToggleProgress(favorite, DURATION);

  // key가 없으면 사라지던 +의 뷰가 재사용되어 투명도가 그대로 남는다.
  if (!favorite) {
    return (
      <Animated.View
        key="plus"
        style={{ transform: [{ scale: cancelScale(progress) }] }}
      >
        <LegacyIcon name="plus" size={ICON_SIZE} color={colors.muted} />
      </Animated.View>
    );
  }

  return (
    <>
      <Animated.View
        key="leaving"
        pointerEvents="none"
        style={[
          styles.leaving,
          {
            opacity: progress.interpolate({
              inputRange: [0, 0.33, 1],
              outputRange: [1, 0, 0],
            }),
            transform: [
              {
                rotate: progress.interpolate({
                  inputRange: [0, 0.33, 1],
                  outputRange: ['0deg', '90deg', '90deg'],
                }),
              },
              {
                scale: progress.interpolate({
                  inputRange: [0, 0.33, 1],
                  outputRange: [1, 0.4, 0.4],
                }),
              },
            ],
          },
        ]}
      >
        <LegacyIcon name="plus" size={ICON_SIZE} color={colors.muted} />
      </Animated.View>
      <Animated.View
        key="check"
        style={{
          opacity: progress.interpolate({
            inputRange: [0, 0.18, 0.59, 1],
            outputRange: [0, 0, 1, 1],
          }),
          transform: [
            {
              rotate: progress.interpolate({
                inputRange: [0, 0.18, 0.59, 0.8, 1],
                outputRange: ['-90deg', '-90deg', '8deg', '-3deg', '0deg'],
              }),
            },
            {
              scale: progress.interpolate({
                inputRange: [0, 0.18, 0.59, 0.8, 1],
                outputRange: [0.3, 0.3, 1.2, 0.96, 1],
              }),
            },
          ],
        }}
      >
        <LegacyIcon name="check" size={ICON_SIZE} color={colors.point} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  leaving: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
