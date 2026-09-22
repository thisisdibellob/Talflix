import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { LegacyIcon, type LegacyIconName } from '../../components/LegacyIcon';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import {
  downloadEscapeMap,
  getEscapeMapDetail,
  type EscapeMapDetail,
} from '../../services/content/contentService';
import { ApiError } from '../../services/api/apiClient';
import type {
  Difficulty,
  Playtime,
  Quality,
  RootStackParamList,
} from '../../types/content';
import {
  formatGenres,
  formatReleaseDate,
} from '../../utils/catalog';

type Props = NativeStackScreenProps<RootStackParamList, 'Detail'>;

const qualityCategories: { value: Quality; imageName: string }[] = [
  { value: 'BASIC', imageName: 'icon_basic' },
  { value: 'STANDARD', imageName: 'icon_standard' },
  { value: 'GOOD', imageName: 'icon_good' },
  { value: 'EXCELLENT', imageName: 'icon_excellent' },
  { value: 'MASTERPIECE', imageName: 'icon_masterpiece' },
];

const difficultyCategories: { value: Difficulty; imageName: string }[] = [
  { value: 'EASY', imageName: 'icon_easy' },
  { value: 'NORMAL', imageName: 'icon_normal' },
  { value: 'HARD', imageName: 'icon_hard' },
];

const playtimeCategories: { value: Playtime; imageName: string }[] = [
  { value: 'TIME_5M', imageName: 'icon_5m' },
  { value: 'TIME_10M', imageName: 'icon_10m' },
  { value: 'TIME_15M', imageName: 'icon_15m' },
  { value: 'TIME_20M', imageName: 'icon_20m' },
  { value: 'TIME_30M', imageName: 'icon_30m' },
  { value: 'TIME_40M', imageName: 'icon_40m' },
  { value: 'TIME_1H', imageName: 'icon_1h' },
  { value: 'TIME_1H30M', imageName: 'icon_1h30m' },
  { value: 'TIME_2H', imageName: 'icon_2h' },
  { value: 'TIME_3H', imageName: 'icon_3h' },
];

function Action({
  icon,
  label,
  color,
  onPress,
}: {
  icon: LegacyIconName;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.action} onPress={onPress}>
      <View style={styles.actionIcon}>
        <LegacyIcon
          name={icon}
          size={icon === 'plus' || icon === 'check' ? 33 : 28}
          color={color}
        />
      </View>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function MainInfo({
  label,
  image,
  onPress,
}: {
  label: string;
  image: ReturnType<typeof getImageAsset>;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}별 맵 보기`}
      style={styles.mainInfoItem}
      onPress={onPress}
    >
      <Text style={styles.mainInfoLabel}>{label}</Text>
      {image ? (
        <Image source={image} style={styles.mainInfoImage} />
      ) : (
        <View style={styles.mainInfoImage} />
      )}
    </Pressable>
  );
}

function DetailRow({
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
    <Text style={styles.detailValue} numberOfLines={onPress && !expanded ? 1 : undefined}>
      {value}
    </Text>
  );
  return (
    <View style={[styles.detailRow, expanded && styles.detailRowExpanded]}>
      <Text style={styles.detailLabel}>{label} : </Text>
      {onPress ? (
        <Pressable style={styles.detailLink} onPress={onPress}>
          {content}
        </Pressable>
      ) : (
        content
      )}
    </View>
  );
}

export function ContentDetailScreen({ navigation, route }: Props) {
  const uuid = route.params.uuid;
  const { width } = useWindowDimensions();
  const {
    favorites,
    likes,
    setFavorite,
    setLike,
    syncMapReactionState,
  } = useAppState();
  const [detail, setDetail] = useState<EscapeMapDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailFailed, setDetailFailed] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imagesLoading, setImagesLoading] = useState(true);
  const [imagesFailed, setImagesFailed] = useState(false);
  const [imageLoadErrors, setImageLoadErrors] = useState<Record<number, true>>({});
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isSourceExpanded, setIsSourceExpanded] = useState(false);
  const content = detail?.content;
  const recommendations = detail?.recommendMaps ?? [];

  useEffect(() => {
    let cancelled = false;

    setDetail(null);
    setDetailLoading(true);
    setDetailFailed(false);
    setImageUrls([]);
    setImageLoadErrors({});
    setActiveImageIndex(0);
    setImagesLoading(true);
    setImagesFailed(false);
    setIsSourceExpanded(false);

    getEscapeMapDetail(uuid)
      .then(response => {
        if (!cancelled) {
          setDetail(response);
          setLikeCount(response.likeCount);
          syncMapReactionState(
            {
              uuid: response.uuid,
              title: response.content.title,
              thumbnailUrl: response.imageUrls[0] ?? '',
            },
            response.isLike,
            response.isFavorite,
          );
          setImageUrls(response.imageUrls);
          setImagesFailed(response.imageUrls.length === 0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailFailed(true);
          setImagesFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDetailLoading(false);
          setImagesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [syncMapReactionState, uuid]);

  if (detailLoading) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.point} />
      </View>
    );
  }

  if (detailFailed || !content) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.missing}>콘텐츠를 불러올 수 없습니다.</Text>
      </View>
    );
  }

  const mapInfo = {
    uuid: detail.uuid,
    title: content.title,
    thumbnailUrl: detail.imageUrls[0] ?? '',
  };
  const favorite = favorites.some(item => item.uuid === detail.uuid);
  const liked = likes.some(item => item.uuid === detail.uuid);
  const qualityCategory = qualityCategories[content.quality - 1];
  const difficultyCategory = difficultyCategories[content.difficulty - 1];
  const playtimeCategory = playtimeCategories[content.playTime - 1];
  const toggleLike = () => {
    const nextLiked = !liked;
    setLike(mapInfo, nextLiked);
    setLikeCount(previous => Math.max(0, previous + (nextLiked ? 1 : -1)));
  };

  const download = async () => {
    if (isDownloading) {
      return;
    }

    setIsDownloading(true);
    try {
      await downloadEscapeMap(detail.uuid);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        Alert.alert(
          '오늘 다운로드 횟수 소진',
          '오늘 다운로드 가능 횟수를 모두 사용했습니다.',
        );
        return;
      }

      Alert.alert(
        '다운로드 실패',
        error instanceof ApiError
          ? error.message
          : '맵 파일을 다운로드할 수 없습니다.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const share = () =>
    Share.share({
      message: `탈플릭스 탈출맵 ${content.title}\nhttps://talflix.com/post?uuid=${encodeURIComponent(detail.uuid)}`,
    });


  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {imagesLoading || imagesFailed ? (
        <View style={[styles.imageSlot, { width }]}>
          {imagesLoading ? (
            <ActivityIndicator color={colors.point} />
          ) : (
            <Text style={styles.imageErrorText}>이미지를 불러올 수 없습니다.</Text>
          )}
        </View>
      ) : (
        <FlatList
          horizontal
          pagingEnabled
          data={imageUrls}
          initialNumToRender={2}
          maxToRenderPerBatch={1}
          windowSize={3}
          keyExtractor={(item, index) => `${item}-${index}`}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={({ nativeEvent }) => {
            const pageWidth = nativeEvent.layoutMeasurement.width;
            if (pageWidth > 0) {
              const nextIndex = Math.max(
                0,
                Math.min(
                  Math.round(nativeEvent.contentOffset.x / pageWidth),
                  imageUrls.length - 1,
                ),
              );
              setActiveImageIndex(nextIndex);

              const nextImageUrl = imageUrls[nextIndex + 1];
              if (nextImageUrl) {
                Image.prefetch(nextImageUrl).catch(() => undefined);
              }
            }
          }}
          renderItem={({ item, index }) => (
            <View style={[styles.imageSlot, { width }]}>
              <View style={styles.imageSlotBase} />
              {!imageLoadErrors[index] && item ? (
                <Image
                  source={{ uri: item }}
                  style={styles.imageSlotImage}
                  resizeMode="cover"
                  onError={() =>
                    setImageLoadErrors(previous => ({
                      ...previous,
                      [index]: true,
                    }))
                  }
                />
              ) : null}
            </View>
          )}
        />
      )}

      <View style={styles.dots}>
        {imageUrls.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              index === activeImageIndex && styles.activeDot,
            ]}
          />
        ))}
      </View>

      <View style={styles.mainInfo}>
        <MainInfo
          label="퀄리티"
          image={getImageAsset(qualityCategory.imageName)}
          onPress={() =>
            navigation.navigate('MyList', {
              category: { type: 'quality', ...qualityCategory },
            })
          }
        />
        <View style={styles.divider} />
        <MainInfo
          label="난이도"
          image={getImageAsset(difficultyCategory.imageName)}
          onPress={() =>
            navigation.navigate('MyList', {
              category: { type: 'difficulty', ...difficultyCategory },
            })
          }
        />
        <View style={styles.divider} />
        <MainInfo
          label="플레이 타임"
          image={getImageAsset(playtimeCategory.imageName)}
          onPress={() =>
            navigation.navigate('MyList', {
              category: { type: 'playtime', ...playtimeCategory },
            })
          }
        />
      </View>

      <View style={styles.details}>
        <DetailRow label="제목" value={content.title} />
        <DetailRow
          label="출시일"
          value={formatReleaseDate(content.releaseDate)}
        />
        <DetailRow label="장르" value={formatGenres(content.genres)} />
        <DetailRow
          label="다운로드 수"
          value={`${detail.downloadCount.toLocaleString()}회`}
        />
        <DetailRow
          label="플레이인원"
          value={content.players === 0 ? '∞' : `${content.players}명`}
        />
        <DetailRow
          label="원산지"
          value={content.origin === 1 ? '한국' : '해외'}
        />
        <DetailRow label="제작자" value={content.creator} />
        <DetailRow
          label="출처"
          value={content.sourceUrl || 'Unknown'}
          expanded={isSourceExpanded}
          onPress={() => setIsSourceExpanded(previous => !previous)}
        />
      </View>

      <View style={styles.actions}>
        <Action
          icon={favorite ? 'check' : 'plus'}
          label="찜하기"
          color={favorite ? colors.point : colors.muted}
          onPress={() => setFavorite(mapInfo, !favorite)}
        />
        <Action
          icon={liked ? 'likeFill' : 'like'}
          label={`${likeCount}`}
          color={liked ? colors.point : colors.muted}
          onPress={toggleLike}
        />
        <Action
          icon="share"
          label="공유"
          color={colors.muted}
          onPress={share}
        />
      </View>

      <Pressable
        style={[styles.download, isDownloading && styles.downloadDisabled]}
        onPress={download}
        disabled={isDownloading}
      >
        <Text style={styles.downloadText}>
          {isDownloading ? '다운로드 중...' : '다운로드'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.maker}
        onPress={() =>
          navigation.navigate('MyList', { creator: content.creator })
        }
      >
        <View style={styles.makerImage} />
        <Text style={styles.makerName}>{content.creator}</Text>
      </Pressable>

      <Text style={styles.recommendTitle}>추천작</Text>
      <View style={styles.recommendGrid}>
        {recommendations.map(map => (
          <SimpleMapCard
            key={map.uuid}
            map={map}
            width={(width - 50) / 2}
            onPress={() =>
              navigation.push('Detail', { uuid: map.uuid })
            }
          />
        ))}
      </View>

      <Pressable style={styles.back} onPress={navigation.goBack}>
        <LegacyIcon name="back" size={26} color={colors.muted} />
        <Text style={styles.backText}>돌아가기</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 80 },
  missing: { color: colors.text, textAlign: 'center' },
  imageSlot: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  imageSlotBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageSlotImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  imageErrorText: { color: colors.secondaryText, fontSize: 13 },
  dots: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surface,
  },
  activeDot: { backgroundColor: colors.muted },
  mainInfo: {
    height: 100,
    marginHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainInfoItem: { flex: 1, height: '100%', alignItems: 'center' },
  mainInfoLabel: {
    color: colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
  },
  mainInfoImage: {
    width: 50,
    height: 50,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: colors.surface,
  },
  divider: { width: 1, height: 70, backgroundColor: colors.secondaryText },
  details: {
    marginHorizontal: 20,
    marginTop: 30,
    borderRadius: 10,
    backgroundColor: colors.surface,
    padding: 20,
  },
  detailRow: {
    minHeight: 21,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailRowExpanded: { alignItems: 'flex-start' },
  detailLabel: { color: colors.secondaryText, fontWeight: '700', fontSize: 15 },
  detailValue: { color: colors.secondaryText, fontSize: 14 },
  detailLink: { flex: 1 },
  actions: {
    height: 50,
    marginTop: 30,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
  },
  action: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  actionIcon: {
    width: 36,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    height: 15,
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
    textAlign: 'center',
  },
  download: {
    height: 60,
    marginHorizontal: 20,
    marginTop: 25,
    borderRadius: 10,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadDisabled: { opacity: 0.6 },
  downloadText: { color: colors.black, fontSize: 14, fontWeight: '700' },
  maker: {
    height: 130,
    marginTop: 50,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  makerImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.surface,
  },
  makerName: {
    color: colors.text,
    marginTop: 10,
    fontSize: 16,
  },
  recommendTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 20,
    marginLeft: 20,
  },
  recommendGrid: {
    marginTop: 20,
    marginLeft: 20,
    marginRight: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  back: {
    height: 40,
    marginTop: 35,
    marginBottom: 16,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    flexDirection: 'row',
    alignSelf: 'center',
  },
  backText: { color: colors.text, fontSize: 14 },
});
