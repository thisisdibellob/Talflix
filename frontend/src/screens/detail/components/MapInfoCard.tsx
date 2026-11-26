import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../constants/theme';
import type { EscapeMapDetail } from '../../../types/content';
import { formatGenres, formatReleaseDate } from '../../../utils/format';

function InfoRow({
  label,
  value,
  onPress,
  expanded = false,
}: {
  label: string;
  value: string;
  onPress?: () => void;
  expanded?: boolean;
}) {
  const content = (
    <Text
      style={styles.value}
      numberOfLines={onPress && !expanded ? 1 : undefined}
    >
      {value}
    </Text>
  );
  return (
    <View style={[styles.row, expanded && styles.rowExpanded]}>
      <Text style={styles.label}>{label} : </Text>
      {onPress ? (
        <Pressable style={styles.link} onPress={onPress}>
          {content}
        </Pressable>
      ) : (
        content
      )}
    </View>
  );
}

/** 제목, 출시일, 장르 등 맵의 텍스트 정보. 출처는 눌러서 전체를 펼친다. */
export function MapInfoCard({ detail }: { detail: EscapeMapDetail }) {
  const [sourceExpanded, setSourceExpanded] = useState(false);

  return (
    <View style={styles.container}>
      <InfoRow label="제목" value={detail.title} />
      <InfoRow label="출시일" value={formatReleaseDate(detail.releaseDate)} />
      <InfoRow label="장르" value={formatGenres(detail.genres)} />
      <InfoRow
        label="다운로드 수"
        value={`${detail.downloadCount.toLocaleString()}회`}
      />
      <InfoRow
        label="플레이인원"
        value={detail.players === 0 ? '∞' : `${detail.players}명`}
      />
      <InfoRow
        label="원산지"
        value={detail.language === 'KOREA' ? '한국' : '해외'}
      />
      <InfoRow label="제작자" value={detail.creator} />
      <InfoRow
        label="출처"
        value={detail.sourceUrl || 'Unknown'}
        expanded={sourceExpanded}
        onPress={() => setSourceExpanded(previous => !previous)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 30,
    borderRadius: 10,
    backgroundColor: colors.surface,
    padding: 20,
  },
  row: {
    minHeight: 21,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowExpanded: { alignItems: 'flex-start' },
  label: { color: colors.secondaryText, fontWeight: '700', fontSize: 15 },
  value: { color: colors.secondaryText, fontSize: 14 },
  link: { flex: 1 },
});
