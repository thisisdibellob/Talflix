import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../constants/theme';

const MAP_PATH =
  'M3 6.5L8 4.5V18.5L3 20.5zM9.5 4.5L13.05 5.9A6 6 0 0 0 14.5 8.97V20.5L9.5 18.5zM16 10.2A6 6 0 0 0 21 10.66V18.5L16 20.5z';
const SPARKLE_PATH =
  'M19 .8c.5 2.6 1.6 3.7 4.2 4.2c-2.6.5-3.7 1.6-4.2 4.2c-.5-2.6-1.6-3.7-4.2-4.2c2.6-.5 3.7-1.6 4.2-4.2z';
// 반짝임이 오른쪽 위로 튀어나온 만큼 옮기고 줄여 다른 탭 아이콘과 크기·중심을 맞춘다
const VIEW_BOX = '-0.4 -1.6 26 26';

/** 지도에 반짝임을 더한 '새로운 작품' 아이콘. */
export function NewWorkIcon({
  size = 24,
  color = colors.muted,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX}>
      <Path d={MAP_PATH} fill={color} />
      <Path d={SPARKLE_PATH} fill={color} />
    </Svg>
  );
}
