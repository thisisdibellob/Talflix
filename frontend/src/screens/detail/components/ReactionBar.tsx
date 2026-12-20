import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LegacyIcon } from '../../../components/LegacyIcon';
import { colors } from '../../../constants/theme';
import { FavoriteIcon } from './FavoriteIcon';
import { LikeIcon } from './LikeIcon';
import { RollingCount } from './RollingCount';

type Props = {
  favorite: boolean;
  liked: boolean;
  likeCount: number;
  onToggleFavorite: () => void;
  onToggleLike: () => void;
  onShare: () => void;
};

const LABEL_HEIGHT = 15;

function Action({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      {/* 애니메이션 중 교체되는 뷰가 터치를 받으면 연타가 씹히므로 버튼이 직접 받는다. */}
      <View pointerEvents="none" style={styles.icon}>
        {icon}
      </View>
      <View pointerEvents="none" style={styles.labelBox}>
        {label}
      </View>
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
        icon={<FavoriteIcon favorite={favorite} />}
        label={<Text style={styles.label}>찜하기</Text>}
        onPress={onToggleFavorite}
      />
      <Action
        icon={<LikeIcon liked={liked} />}
        label={
          <RollingCount
            value={likeCount}
            height={LABEL_HEIGHT}
            style={styles.label}
          />
        }
        onPress={onToggleLike}
      />
      <Action
        icon={<LegacyIcon name="share" size={28} color={colors.muted} />}
        label={<Text style={styles.label}>공유</Text>}
        onPress={onShare}
      />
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
  labelBox: { alignSelf: 'stretch', marginTop: 2 },
  label: {
    height: LABEL_HEIGHT,
    color: colors.muted,
    fontSize: 10,
    lineHeight: LABEL_HEIGHT,
    textAlign: 'center',
  },
});
