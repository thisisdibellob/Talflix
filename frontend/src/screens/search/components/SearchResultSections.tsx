import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../../../constants/theme';
import type { SimpleCreatorInfo, SimpleMapInfo } from '../../../types/content';

/** Section heading used between the search result blocks. */
export function SectionTitle({
  title,
  count,
  actionLabel,
  onAction,
}: {
  title: string;
  count?: number;
  /** Optional link on the right, e.g. "전체 보기". */
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {count !== undefined && (
        <Text style={styles.sectionCount}>{count.toLocaleString()}</Text>
      )}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={10}
          style={styles.sectionAction}
          accessibilityRole="button"
          accessibilityLabel={`${title} ${actionLabel}`}
        >
          <Text style={styles.sectionActionText}>{actionLabel}</Text>
          <MaterialIcons
            name="chevron-right"
            size={18}
            color={colors.secondaryText}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

function useImageFailed(uri?: string) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [uri]);
  return [failed, () => setFailed(true)] as const;
}

/** Large card for the best-matching map, with the title over the image. */
export function TopResultCard({
  map,
  onPress,
}: {
  map: SimpleMapInfo;
  onPress: (map: SimpleMapInfo) => void;
}) {
  const [failed, onError] = useImageFailed(map.thumbnailUrl);

  return (
    <Pressable
      style={styles.topCard}
      onPress={() => onPress(map)}
      accessibilityRole="button"
      accessibilityLabel={`최상위 결과 ${map.title}`}
    >
      {!failed && map.thumbnailUrl ? (
        <Image
          source={{ uri: map.thumbnailUrl }}
          style={styles.fill}
          resizeMode="cover"
          onError={onError}
        />
      ) : null}
      <View style={[styles.fill, styles.topCardShade]} />
      <View style={styles.topCardText}>
        <Text style={styles.topCardTitle} numberOfLines={2}>
          {map.title}
        </Text>
      </View>
    </Pressable>
  );
}

export const CREATOR_AVATAR_SIZE = 64;

/** 제작자 목록의 key. 페이지를 이어 붙일 때 중복 제거에도 쓴다. */
export function creatorKey(creator: SimpleCreatorInfo, index: number) {
  return creator.creator || creator.thumbnailUrl || `index:${index}`;
}

/** Round avatar + name, laid out in a horizontal row. */
export function CreatorAvatar({
  creator,
  onPress,
}: {
  creator: SimpleCreatorInfo;
  onPress: (creator: SimpleCreatorInfo) => void;
}) {
  const [failed, onError] = useImageFailed(creator.thumbnailUrl);

  return (
    <Pressable
      style={styles.creator}
      onPress={() => onPress(creator)}
      accessibilityRole="button"
      accessibilityLabel={`제작자 ${creator.creator}`}
    >
      <View style={styles.avatar}>
        {!failed && creator.thumbnailUrl ? (
          <Image
            source={{ uri: creator.thumbnailUrl }}
            style={styles.fill}
            resizeMode="cover"
            onError={onError}
          />
        ) : (
          <Text style={styles.avatarInitial}>
            {creator.creator.trim().charAt(0).toUpperCase()}
          </Text>
        )}
      </View>
      <Text style={styles.creatorName} numberOfLines={1}>
        {creator.creator}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 24,
    marginBottom: 12,
    marginHorizontal: 20,
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  sectionCount: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  sectionAction: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
  },
  sectionActionText: { color: colors.secondaryText, fontSize: 13 },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topCard: {
    marginHorizontal: 20,
    aspectRatio: 16 / 9,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    justifyContent: 'flex-end',
  },
  topCardShade: {
    experimental_backgroundImage:
      'linear-gradient(to top, rgba(0, 0, 0, 0.8) 0%, rgba(0, 0, 0, 0) 60%)',
  },
  topCardText: { padding: 16 },
  topCardTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  creator: { width: CREATOR_AVATAR_SIZE + 12, alignItems: 'center' },
  avatar: {
    width: CREATOR_AVATAR_SIZE,
    height: CREATOR_AVATAR_SIZE,
    borderRadius: CREATOR_AVATAR_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: colors.secondaryText,
    fontSize: 22,
    fontWeight: '700',
  },
  creatorName: {
    color: colors.text,
    fontSize: 12,
    marginTop: 7,
    maxWidth: CREATOR_AVATAR_SIZE + 12,
  },
});
