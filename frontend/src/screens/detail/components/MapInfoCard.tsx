import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import type { EscapeMapDetail } from '../../../types/content';
import { formatReleaseDate } from '../../../utils/format';

type Props = {
  detail: EscapeMapDetail;
  onPressCreator: () => void;
};

/** 가장 긴 이름('플레이인원')이 들어가는 폭. 값은 이 폭 안으로 들어오지 않는다. */
const LABEL_WIDTH = 70;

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
  const { fontScale } = useWindowDimensions();
  const content = (
    <Text
      style={styles.value}
      numberOfLines={onPress && !expanded ? 1 : undefined}
    >
      {value}
    </Text>
  );
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { width: LABEL_WIDTH * fontScale }]}>
        {label}
      </Text>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          style={styles.valueArea}
          onPress={onPress}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.valueArea}>{content}</View>
      )}
    </View>
  );
}

/** 맵의 텍스트 정보와 제작자. 출처는 눌러서 전체를 펼친다. */
export function MapInfoCard({ detail, onPressCreator }: Props) {
  const [sourceExpanded, setSourceExpanded] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.rows}>
        <InfoRow
          label="플레이인원"
          value={detail.players === 0 ? '∞' : `${detail.players}명`}
        />
        <InfoRow label="출시일" value={formatReleaseDate(detail.releaseDate)} />
        <InfoRow
          label="원산지"
          value={detail.language === 'KOREA' ? '한국' : '해외'}
        />
        <InfoRow
          label="출처"
          value={detail.sourceUrl || 'Unknown'}
          expanded={sourceExpanded}
          onPress={() => setSourceExpanded(previous => !previous)}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${detail.creator}, 이 제작자의 다른 맵`}
        style={styles.creator}
        onPress={onPressCreator}
      >
        <View style={styles.avatar}>
          <Text style={styles.initial} allowFontScaling={false}>
            {Array.from(detail.creator)[0]?.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.creatorName} numberOfLines={1}>
          {detail.creator}
        </Text>
        <LegacyIcon name="arrow" size={22} color={colors.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 36,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
  },
  rows: { paddingVertical: 8 },
  row: {
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  label: { color: colors.secondaryText, fontSize: 14 },
  valueArea: { flex: 1 },
  value: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  creator: {
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#43464F',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { color: colors.point, fontSize: 14, fontWeight: '700' },
  creatorName: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
