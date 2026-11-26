import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  difficultyOptions,
  findOption,
  playtimeOptions,
  qualityOptions,
} from '../../../constants/catalog';
import { colors } from '../../../constants/theme';
import { getImageAsset } from '../../../data/images.generated';
import type {
  EscapeMapDetail,
  MapCategoryFilter,
} from '../../../types/content';

type Props = {
  detail: EscapeMapDetail;
  onPressCategory: (category: MapCategoryFilter) => void;
};

function CategoryItem({
  label,
  imageName,
  onPress,
}: {
  label: string;
  imageName: string | undefined;
  onPress: () => void;
}) {
  const image = imageName ? getImageAsset(imageName) : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}별 맵 보기`}
      style={styles.item}
      onPress={onPress}
    >
      <Text style={styles.label}>{label}</Text>
      {image ? (
        <Image source={image} style={styles.image} />
      ) : (
        <View style={styles.image} />
      )}
    </Pressable>
  );
}

/** 퀄리티/난이도/플레이 타임 아이콘. 누르면 같은 분류의 맵 목록으로 이동한다. */
export function CategorySummary({ detail, onPressCategory }: Props) {
  return (
    <View style={styles.container}>
      <CategoryItem
        label="퀄리티"
        imageName={findOption(qualityOptions, detail.quality)?.imageName}
        onPress={() =>
          onPressCategory({ type: 'quality', value: detail.quality })
        }
      />
      <View style={styles.divider} />
      <CategoryItem
        label="난이도"
        imageName={findOption(difficultyOptions, detail.difficulty)?.imageName}
        onPress={() =>
          onPressCategory({ type: 'difficulty', value: detail.difficulty })
        }
      />
      <View style={styles.divider} />
      <CategoryItem
        label="플레이 타임"
        imageName={findOption(playtimeOptions, detail.playtime)?.imageName}
        onPress={() =>
          onPressCategory({ type: 'playtime', value: detail.playtime })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 100,
    marginHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: { flex: 1, height: '100%', alignItems: 'center' },
  label: {
    color: colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
  },
  image: {
    width: 50,
    height: 50,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: colors.surface,
  },
  divider: { width: 1, height: 70, backgroundColor: colors.secondaryText },
});
