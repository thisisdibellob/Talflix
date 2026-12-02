import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';

export function DownloadStorageSummary({ used, limit, onPress }: {
  used: number; limit: number; onPress?: () => void;
}) {
  const count = Math.min(used, limit);
  const remaining = limit - count;
  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`저장 공간 ${limit}개 중 ${count}개 사용`}
      accessibilityHint={onPress ? '저장 한도 안내를 엽니다' : undefined}
    >
      <View style={styles.top}>
        <Text style={styles.label}>저장 공간</Text>
        <Text style={styles.count}>
          <Text style={styles.used}>{count}</Text>
          <Text style={styles.limit}> / {limit}개</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(count / limit) * 100}%` }]} />
      </View>
      <Text style={styles.hint}>
        {remaining > 0
          ? `${remaining}개 더 다운로드 가능`
          : '가득 찼어요 · 새로 받으면 가장 오래된 맵부터 정리돼요'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  label: { color: colors.text, fontSize: 13 },
  count: { fontSize: 13 },
  used: { color: colors.point, fontSize: 16, fontWeight: '700' },
  limit: { color: colors.muted },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.background, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.point },
  hint: { color: colors.muted, fontSize: 11, marginTop: 8 },
});
