import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  LegacyIcon,
  type LegacyIconName,
} from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';

type Props = {
  favorite: boolean;
  liked: boolean;
  likeCount: number;
  onToggleFavorite: () => void;
  onToggleLike: () => void;
  onShare: () => void;
};

function Action({
  icon,
  label,
  active = false,
  large = false,
  onPress,
}: {
  icon: LegacyIconName;
  label: string;
  active?: boolean;
  large?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <View style={styles.icon}>
        <LegacyIcon
          name={icon}
          size={large ? 33 : 28}
          color={active ? colors.point : colors.muted}
        />
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

/** 찜하기 / 좋아요 / 공유 버튼. */
export function ReactionBar({
  favorite,
  liked,
  likeCount,
  onToggleFavorite,
  onToggleLike,
  onShare,
}: Props) {
  return (
    <View style={styles.container}>
      <Action
        icon={favorite ? 'check' : 'plus'}
        label="찜하기"
        active={favorite}
        large
        onPress={onToggleFavorite}
      />
      <Action
        icon={liked ? 'likeFill' : 'like'}
        label={`${likeCount}`}
        active={liked}
        onPress={onToggleLike}
      />
      <Action icon="share" label="공유" onPress={onShare} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 50,
    marginTop: 28,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
  },
  action: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  icon: {
    width: 36,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    height: 15,
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
    textAlign: 'center',
  },
});
