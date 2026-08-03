import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { ContentRow } from '../../components/ContentRow';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { contentByCode } from '../../data/contents.generated';
import { getContentImages } from '../../data/images.generated';
import { downloadContent } from '../../services/content/contentService.disabled';
import type { RootStackParamList } from '../../types/content';
import {
  difficultyNames,
  formatGenres,
  formatReleaseDate,
  playTimeNames,
  qualityNames,
  recommendationsFor,
} from '../../utils/catalog';

type Props = NativeStackScreenProps<RootStackParamList, 'Detail'>;

function Action({
  icon,
  label,
  active,
  onPress,
}: {
  icon: string;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <Text style={[styles.actionIcon, active && styles.active]}>{icon}</Text>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function ContentDetailScreen({ navigation, route }: Props) {
  const linkedId = (route.params as { id?: string }).id;
  const code = route.params.code ?? linkedId?.replace('talchulmapContent', '');
  const content = code ? contentByCode.get(code) : undefined;
  const { width } = useWindowDimensions();
  const { favorites, likes, toggleFavorite, toggleLike } = useAppState();
  const [sourceExpanded, setSourceExpanded] = useState(false);
  const images = content ? getContentImages(content.code) : [];
  const recommendations = useMemo(
    () => (content ? recommendationsFor(content) : []),
    [content],
  );

  if (!content) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="콘텐츠" onBack={navigation.goBack} />
        <Text style={styles.missing}>콘텐츠를 찾을 수 없습니다.</Text>
      </View>
    );
  }
  const numericCode = Number(content.code);
  const download = async () => {
    try {
      await downloadContent();
    } catch {
      Alert.alert(
        '다운로드 기능 비활성화',
        'Firebase 연동이 제외되어 현재 다운로드할 수 없습니다.',
      );
    }
  };
  const share = () =>
    Share.share({
      message: `탈플릭스 탈출맵 ${content.title}\ntalflix://post?id=talchulmapContent${content.code}`,
    });

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <FlatList
          horizontal
          pagingEnabled
          data={images}
          keyExtractor={(_, index) => String(index)}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <Image
              source={item}
              style={{ width, aspectRatio: 16 / 9 }}
              resizeMode="cover"
            />
          )}
        />
        <Text style={styles.title}>{content.title}</Text>
        <View style={styles.actions}>
          <Action icon="↓" label="다운로드" onPress={download} />
          <Action icon="↗" label="공유" onPress={share} />
          <Action
            icon={favorites.includes(numericCode) ? '✓' : '+'}
            label="찜"
            active={favorites.includes(numericCode)}
            onPress={() => toggleFavorite(numericCode)}
          />
          <Action
            icon={likes.includes(numericCode) ? '♥' : '♡'}
            label="좋아요"
            active={likes.includes(numericCode)}
            onPress={() => toggleLike(numericCode)}
          />
        </View>
        <View style={styles.infoGrid}>
          <Info
            label="퀄리티"
            value={qualityNames[content.quality] ?? String(content.quality)}
          />
          <Info
            label="난이도"
            value={
              difficultyNames[content.difficulty] ?? String(content.difficulty)
            }
          />
          <Info
            label="플레이타임"
            value={playTimeNames[content.playTime] ?? String(content.playTime)}
          />
          <Info label="출시일" value={formatReleaseDate(content.releaseDate)} />
          <Info
            label="인원"
            value={content.players === 0 ? '∞' : `${content.players}명`}
          />
          <Info label="원산지" value={content.origin === 1 ? '한국' : '해외'} />
          <Info label="장르" value={formatGenres(content.genres)} />
        </View>
        <Pressable
          style={styles.creator}
          onPress={() =>
            navigation.navigate('MyList', { creator: content.creator })
          }
        >
          <View style={styles.creatorAvatar} />
          <View>
            <Text style={styles.infoLabel}>제작자</Text>
            <Text style={styles.creatorName}>{content.creator} ›</Text>
          </View>
        </Pressable>
        <Pressable
          style={styles.source}
          onPress={() => setSourceExpanded(value => !value)}
        >
          <Text style={styles.infoLabel}>출처</Text>
          <Text
            style={styles.sourceText}
            numberOfLines={sourceExpanded ? undefined : 1}
          >
            {content.sourceUrl}
          </Text>
        </Pressable>
        <ContentRow
          title="추천 콘텐츠"
          items={recommendations}
          onPress={item => navigation.push('Detail', { code: item.code })}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 50 },
  missing: { color: colors.text, textAlign: 'center', marginTop: 100 },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 24,
  },
  action: { alignItems: 'center', minWidth: 66 },
  actionIcon: { fontSize: 28, color: colors.text, height: 36 },
  active: { color: colors.point },
  actionText: { fontSize: 11, color: colors.secondaryText },
  infoGrid: {
    marginHorizontal: 20,
    padding: 18,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  info: { width: '50%', paddingVertical: 8 },
  infoLabel: { fontSize: 11, color: colors.muted },
  infoValue: { fontSize: 14, color: colors.text, marginTop: 3 },
  creator: { margin: 20, flexDirection: 'row', alignItems: 'center' },
  creatorAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.surface,
    marginRight: 12,
  },
  creatorName: { color: colors.text, fontSize: 16, marginTop: 4 },
  source: {
    marginHorizontal: 20,
    marginBottom: 28,
    padding: 14,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  sourceText: { color: colors.secondaryText, marginTop: 7, lineHeight: 20 },
});
