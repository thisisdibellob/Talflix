import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  CategoryGauge,
  categoryAccessibilityLabel,
  categoryName,
} from '../../../components/CategoryGauge';
import type {
  EscapeMapDetail,
  MapCategoryFilter,
} from '../../../types/content';

type Props = {
  detail: EscapeMapDetail;
  onPressCategory: (category: MapCategoryFilter) => void;
};

/** 퀄리티/난이도/플레이 타임 게이지. 누르면 같은 분류의 맵 목록으로 이동한다. */
export function CategorySummary({ detail, onPressCategory }: Props) {
  const categories: MapCategoryFilter[] = [
    { type: 'quality', value: detail.quality },
    { type: 'difficulty', value: detail.difficulty },
    { type: 'playtime', value: detail.playtime },
  ];

  return (
    <View style={styles.container}>
      {categories.map(category => (
        <Pressable
          key={category.type}
          accessibilityRole="button"
          accessibilityLabel={categoryAccessibilityLabel(category)}
          accessibilityHint={`${categoryName(category)}별 맵 보기`}
          style={styles.item}
          onPress={() => onPressCategory(category)}
        >
          <CategoryGauge category={category} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 28, marginHorizontal: 20, flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center' },
});
