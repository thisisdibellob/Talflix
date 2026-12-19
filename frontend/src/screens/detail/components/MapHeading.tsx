import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import type { Genre } from '../../../types/content';
import { genreOptionsInOrder } from '../../../utils/format';

type Props = {
  title: string;
  downloadCount: number;
  genres: Genre[];
  onPressGenre: (genre: Genre) => void;
};

/** 맵 제목과 다운로드 수, 장르 칩. 장르를 누르면 같은 장르의 맵 목록으로 이동한다. */
export function MapHeading({
  title,
  downloadCount,
  genres,
  onPressGenre,
}: Props) {
  const count = `${downloadCount.toLocaleString()}회`;

  return (
    <View style={styles.container}>
      <Text style={styles.title} lineBreakStrategyIOS="hangul-word">
        {title}
      </Text>
      <View style={styles.chips}>
        <View
          accessible
          accessibilityLabel={`다운로드 ${count}`}
          style={styles.chip}
        >
          <LegacyIcon name="download" size={16} color={colors.point} />
          <Text style={styles.count}>{count}</Text>
        </View>
        {genreOptionsInOrder(genres).map(({ value, label }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${label} 장르 맵 보기`}
            hitSlop={3}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            onPress={() => onPressGenre(value)}
          >
            <Text style={styles.genre}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 20 },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  chips: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    minHeight: 28,
    paddingHorizontal: 11,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pressed: { opacity: 0.6 },
  count: { color: colors.text, fontSize: 13, fontWeight: '700' },
  genre: { color: '#D6D6D6', fontSize: 13 },
});
