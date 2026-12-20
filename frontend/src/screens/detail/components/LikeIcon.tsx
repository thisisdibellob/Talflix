import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { cancelScale, useToggleProgress } from './reactionAnimation';

const DURATION = 590;
const PARTICLES = Array.from({ length: 8 }, (_, index) => {
  const angle = (index * Math.PI) / 4 + 0.2;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

/** 좋아요를 누르면 통통 튀면서 점이 사방으로 퍼지는 엄지 아이콘. */
export function LikeIcon({ liked }: { liked: boolean }) {
  const progress = useToggleProgress(liked, DURATION);
  const scale = liked
    ? progress.interpolate({
        inputRange: [0, 0.13, 0.34, 0.53, 0.71, 1],
        outputRange: [1, 0.8, 1.25, 0.95, 1, 1],
      })
    : cancelScale(progress);

  return (
    <>
      {liked && (
        <View pointerEvents="none" style={styles.particles}>
          {PARTICLES.map(({ x, y }, index) => (
            <Animated.View
              key={index}
              style={[
                styles.particle,
                {
                  opacity: progress.interpolate({
                    inputRange: [0, 0.19, 0.5, 1],
                    outputRange: [0, 0, 1, 0],
                  }),
                  transform: [
                    {
                      translateX: progress.interpolate({
                        inputRange: [0, 0.19, 0.5, 1],
                        outputRange: [x * 8, x * 8, x * 19, x * 27],
                      }),
                    },
                    {
                      translateY: progress.interpolate({
                        inputRange: [0, 0.19, 0.5, 1],
                        outputRange: [y * 8, y * 8, y * 19, y * 27],
                      }),
                    },
                    {
                      scale: progress.interpolate({
                        inputRange: [0, 0.19, 0.5, 1],
                        outputRange: [0.4, 0.4, 1, 0.01],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      )}
      <Animated.View style={{ transform: [{ scale }] }}>
        <LegacyIcon
          name={liked ? 'likeFill' : 'like'}
          size={28}
          color={liked ? colors.point : colors.muted}
        />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  particles: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.point,
  },
});
