import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';

type Props = {
  query: string;
  onChangeQuery: (text: string) => void;
  onClearQuery: () => void;
  /** 적용된 필터 수. 0이면 필터 버튼을 기본 상태로 보여준다. */
  filterCount: number;
  onOpenFilters: () => void;
};

/** 검색어 입력창과 필터 시트를 여는 버튼. */
export function SearchBar({
  query,
  onChangeQuery,
  onClearQuery,
  filterCount,
  onOpenFilters,
}: Props) {
  const hasFilter = filterCount > 0;

  return (
    <View style={styles.searchRow}>
      <View style={styles.searchBox}>
        <LegacyIcon name="search" size={24} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={onChangeQuery}
          placeholder="제목 또는 제작자로 검색하기"
          placeholderTextColor={colors.muted}
          style={styles.input}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <Pressable
            onPress={onClearQuery}
            style={styles.clear}
            accessibilityRole="button"
            accessibilityLabel="검색어 지우기"
          >
            <LegacyIcon name="close" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <Pressable
        onPress={onOpenFilters}
        style={[styles.filterButton, hasFilter && styles.filterButtonActive]}
        accessibilityRole="button"
        accessibilityLabel={
          hasFilter ? `필터 ${filterCount}개 적용됨` : '필터 열기'
        }
      >
        <MaterialIcons
          name="tune"
          size={22}
          color={hasFilter ? colors.point : colors.text}
        />
        {hasFilter && (
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>{filterCount}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 70,
    marginHorizontal: 20,
  },
  searchBox: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
    gap: 10,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: {
    width: 40,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    borderWidth: 1.5,
    borderColor: colors.point,
  },
  filterBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: '#0B2A16', fontSize: 11, fontWeight: '800' },
});
