import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { CatalogOption } from '../../../constants/catalog';
import { colors } from '../../../constants/theme';

type Props<T extends string> = {
  label: string;
  options: CatalogOption<T>[];
  isSelected: (value: T) => boolean;
  onPress: (value: T) => void;
  /** 라벨이 길 때 라벨 칸을 넓힌다. */
  wideLabel?: boolean;
};

/** 라벨과 가로로 스크롤되는 선택 칩 한 줄. */
export function FilterChipRow<T extends string>({
  label,
  options,
  isSelected,
  onPress,
  wideLabel = false,
}: Props<T>) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, wideLabel && styles.wideLabel]}>
        {label} :
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {options.map(option => (
          <Pressable
            key={option.value}
            onPress={() => onPress(option.value)}
            style={[styles.chip, isSelected(option.value) && styles.selected]}
          >
            <Text style={styles.chipText}>{option.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
  },
  label: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    width: 70,
  },
  wideLabel: { width: 90 },
  chips: { gap: 15, paddingRight: 20 },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    minWidth: 60,
    height: 30,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: '#87888B' },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '700' },
});
