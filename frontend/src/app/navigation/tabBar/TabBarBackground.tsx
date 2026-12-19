import React from 'react';
import { StyleSheet } from 'react-native';
import {
  isLiquidGlassSupported,
  LiquidGlassView,
} from '@callstack/liquid-glass';
import { TAB_BAR_RADIUS } from './tabBarStyle';
import { TabHighlight } from './TabHighlight';

/** 탭바 배경. iOS 26 이상은 Liquid Glass를 깔고, 그 외에는 탭바 자체의 반투명 배경을 쓴다. */
export function TabBarBackground() {
  return (
    <>
      {isLiquidGlassSupported && (
        <LiquidGlassView
          effect="regular"
          colorScheme="dark"
          style={styles.glass}
        />
      )}
      <TabHighlight />
    </>
  );
}

const styles = StyleSheet.create({
  glass: {
    ...StyleSheet.absoluteFill,
    borderRadius: TAB_BAR_RADIUS,
  },
});
