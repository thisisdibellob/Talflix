import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../constants/theme';

/** 필터 시트의 섹션 제목. 오른쪽에 현재 값 등 보조 요소를 둘 수 있다. */
export function SectionLabel({
  label,
  children,
}: {
  label: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.sectionLabelRow}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  sectionLabel: { color: colors.text, fontSize: 15, fontWeight: '700' },
});
