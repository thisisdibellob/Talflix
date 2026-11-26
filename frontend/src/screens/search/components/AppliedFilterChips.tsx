import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import type { AppliedFilter } from '../useSearchFilters';

/** 적용된 필터를 칩으로 보여준다. 칩을 누르면 그 필터만, "초기화"는 전부 해제한다. */
export function AppliedFilterChips({
  filters,
  onReset,
}: {
  filters: AppliedFilter[];
  onReset: () => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.appliedChips}
    >
      {filters.map(filter => (
        <Pressable
          key={filter.key}
          onPress={filter.onRemove}
          style={styles.appliedChip}
          accessibilityRole="button"
          accessibilityLabel={`${filter.label} 필터 해제`}
        >
          <Text style={styles.appliedChipText}>{filter.label}</Text>
          <LegacyIcon name="close" size={14} color="#0B2A16" />
        </Pressable>
      ))}
      <Pressable
        onPress={onReset}
        style={styles.resetChip}
        accessibilityRole="button"
      >
        <Text style={styles.resetChipText}>초기화</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  appliedChips: {
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingLeft: 12,
    paddingRight: 9,
    borderRadius: 16,
    backgroundColor: colors.point,
  },
  appliedChipText: { color: '#0B2A16', fontSize: 13, fontWeight: '700' },
  resetChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3B3D45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetChipText: {
    color: colors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
});
