import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  difficultyOptions,
  optionLabel,
  playtimeOptions,
  qualityOptions,
  type CatalogOption,
} from '../constants/catalog';
import { colors } from '../constants/theme';
import type { Difficulty, MapCategoryFilter, Quality } from '../types/content';
import { LegacyIcon, type LegacyIconName } from './LegacyIcon';

type Props = {
  category: MapCategoryFilter;
  size?: 'medium' | 'large';
};

const qualityColors: Record<Quality, string> = {
  BASIC: '#C4FFC0',
  STANDARD: '#99FF94',
  GOOD: '#63F55A',
  EXCELLENT: '#1BFF1B',
  MASTERPIECE: '#C8F000',
};

const difficultyColors: Record<Difficulty, string> = {
  EASY: '#3CD05E',
  NORMAL: '#FFD400',
  HARD: '#FF4B3E',
};

const playtimeColor = '#4FFFB0';

const sizes = {
  medium: { diameter: 68, stroke: 6, icon: 26 },
  large: { diameter: 84, stroke: 7, icon: 32 },
} as const;

/** 전체 단계 중 현재 단계가 차지하는 비율(0~1). 목록에 없는 값이면 0. */
function levelRatio<T extends string>(options: CatalogOption<T>[], value: T) {
  const index = options.findIndex(option => option.value === value);
  return (index + 1) / options.length;
}

function describe(category: MapCategoryFilter): {
  label: string;
  ratio: number;
  icon: LegacyIconName;
  color: string;
} {
  switch (category.type) {
    case 'quality':
      return {
        label: optionLabel(qualityOptions, category.value),
        ratio: levelRatio(qualityOptions, category.value),
        icon: 'star',
        color: qualityColors[category.value],
      };
    case 'difficulty':
      return {
        label: optionLabel(difficultyOptions, category.value),
        ratio: levelRatio(difficultyOptions, category.value),
        icon: 'bolt',
        color: difficultyColors[category.value],
      };
    case 'playtime':
      return {
        label: optionLabel(playtimeOptions, category.value),
        ratio: levelRatio(playtimeOptions, category.value),
        icon: 'time',
        color: playtimeColor,
      };
  }
}

const categoryNames = {
  quality: '퀄리티',
  difficulty: '난이도',
  playtime: '플레이 타임',
} as const;

export function categoryName(category: MapCategoryFilter) {
  return categoryNames[category.type];
}

/** 낭독용 이름. 화면에는 값만 보이므로 분류 이름을 함께 붙인다. */
export function categoryAccessibilityLabel(category: MapCategoryFilter) {
  return `${categoryName(category)} ${describe(category).label}`;
}

/** 퀄리티/난이도/플레이 타임 단계를 채워진 정도로 보여 주는 원형 게이지. */
export function CategoryGauge({ category, size = 'medium' }: Props) {
  const { label, ratio, icon, color } = describe(category);
  const { diameter, stroke, icon: iconSize } = sizes[size];
  const center = diameter / 2;
  const radius = center - stroke / 2 - 1;
  const circumference = 2 * Math.PI * radius;

  return (
    <View
      accessible
      accessibilityLabel={categoryAccessibilityLabel(category)}
      style={styles.container}
    >
      <View style={{ width: diameter, height: diameter }}>
        <Svg width={diameter} height={diameter}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={colors.surface}
            strokeWidth={stroke}
          />
          {ratio > 0 && (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={[circumference * ratio, circumference]}
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}
        </Svg>
        <View style={styles.icon}>
          <LegacyIcon name={icon} size={iconSize} color={color} />
        </View>
      </View>
      <Text
        style={[styles.label, size === 'large' && styles.labelLarge]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { maxWidth: '100%', alignItems: 'center' },
  icon: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    maxWidth: '100%',
    marginTop: 10,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  labelLarge: { marginTop: 8, fontSize: 17, lineHeight: 23 },
});
