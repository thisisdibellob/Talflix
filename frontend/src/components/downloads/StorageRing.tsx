import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../constants/theme';

const TRACK = '#3A3C44';
const T = 'transparent';

/**
 * Color-only progress ring drawn with Views (no SVG dependency).
 * Each border side colors a 90° arc centered on that side, so two colored sides rotated 45°
 * make an exact half arc; rotating that half inside a half-width clip reveals 0–180° of progress.
 */
export function StorageRing({ used, limit, size = 18, stroke = 3.5 }: {
  used: number; limit: number; size?: number; stroke?: number;
}) {
  const progress = Math.max(0, Math.min(1, used / limit));
  const half = size / 2;
  const circle = { width: size, height: size, borderRadius: half, borderWidth: stroke };
  // Arc covering 180–360° (left half) and 0–180° (right half) before extra rotation.
  const leftArc = { borderTopColor: T, borderRightColor: T, borderBottomColor: colors.point, borderLeftColor: colors.point };
  const rightArc = { borderTopColor: colors.point, borderRightColor: colors.point, borderBottomColor: T, borderLeftColor: T };
  const firstHalf = Math.min(progress, 0.5) * 360;
  const secondHalf = Math.max(progress - 0.5, 0) * 360;
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.abs, circle, { borderColor: progress >= 1 ? colors.point : TRACK }]} />
      {progress > 0 && progress < 1 ? (
        <>
          <View style={[styles.clip, { left: half, width: half, height: size }]}>
            <View style={[styles.abs, circle, leftArc, { left: -half, transform: [{ rotate: `${45 + firstHalf}deg` }] }]} />
          </View>
          {secondHalf > 0 ? (
            <View style={[styles.clip, styles.leftClip, { width: half, height: size }]}>
              <View style={[styles.abs, circle, rightArc, { transform: [{ rotate: `${45 + secondHalf}deg` }] }]} />
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', top: 0, left: 0 },
  clip: { position: 'absolute', top: 0, overflow: 'hidden' },
  leftClip: { left: 0 },
});
