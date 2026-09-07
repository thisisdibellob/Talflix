import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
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
import type { RootStackParamList } from '../../types/content';
import {
  formatGenres,
  formatReleaseDate,
} from '../../utils/catalog';

type Props = NativeStackScreenProps<RootStackParamList, 'Detail'>;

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
      <LegacyIcon
        name={icon}
        size={icon === 'plus' || icon === 'check' ? 33 : 28}
        color={color}
      />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function MainInfo({
  label,
  image,
}: {
  label: string;
  image: ReturnType<typeof getImageAsset>;
}) {
  return (
    <View style={styles.mainInfoItem}>
      <Text style={styles.mainInfoLabel}>{label}</Text>
      {image ? (
        <Image source={image} style={styles.mainInfoImage} />
      ) : (
        <View style={styles.mainInfoImage} />
      )}
    </View>
  );
}

function DetailRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const content = (
    <Text style={styles.detailValue} numberOfLines={onPress ? 1 : undefined}>
      {value}
    </Text>
  );
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label} </Text>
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
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const content = detail?.content;
  const recommendations = detail?.recommendMaps ?? [];

  useEffect(() => {
    let cancelled = false;

    setDetail(null);
    setDetailLoading(true);
    setDetailFailed(false);
    setImageUrls([]);
    setActiveImageIndex(0);
    setImagesLoading(true);
    setImagesFailed(false);

    getEscapeMapDetail(uuid)
      .then(response => {
        if (!cancelled) {
          setDetail(response);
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
      message: `탈플릭스 탈출맵 ${content.title}\ntalflix://post?uuid=${detail.uuid}`,
    });
  const openSource = () => {
    if (content.sourceUrl) {
      Linking.openURL(content.sourceUrl).catch(() =>
        Alert.alert('출처를 열 수 없습니다.'),
      );
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {imagesLoading || imagesFailed ? (
        <View style={[styles.imagePlaceholder, { width }]}>
          {imagesLoading ? (
            <ActivityIndicator color={colors.point} />
          ) : (
            <Text style={styles.imageErrorText}>
              이미지를 불러올 수 없습니다.
            </Text>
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
          keyExtractor={item => item}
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
          renderItem={({ item }) => (
            <Image
              source={{ uri: item }}
              style={{ width, aspectRatio: 16 / 9 }}
              resizeMode="cover"
            />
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
          image={getImageAsset(
            `icon_${
              ['', 'basic', 'standard', 'good', 'excellent', 'masterpiece'][
                content.quality
              ]
            }`,
          )}
        />
        <View style={styles.divider} />
        <MainInfo
          label="난이도"
          image={getImageAsset(
            `icon_${
              ['', 'easy', 'normal', 'hard', 'veryhard'][content.difficulty]
            }`,
          )}
        />
        <View style={styles.divider} />
        <MainInfo
          label="플레이 타임"
          image={getImageAsset(
            `icon_${
              [
                '',
                '5m',
                '10m',
                '15m',
                '20m',
                '30m',
                '40m',
                '1h',
                '1h30m',
                '2h',
                '3h',
              ][content.playTime]
            }`,
          )}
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
          onPress={openSource}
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
          label="좋아요"
          color={liked ? colors.point : colors.muted}
          onPress={() => setLike(mapInfo, !liked)}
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
        <LegacyIcon name="back" size={35} color={colors.muted} />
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
  imagePlaceholder: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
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
  detailRow: { minHeight: 21, flexDirection: 'row', alignItems: 'flex-start' },
  detailLabel: { color: colors.secondaryText, fontWeight: '700', fontSize: 14 },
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
  actionText: { color: colors.muted, fontSize: 10, marginTop: 2 },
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
  },
  makerImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
  },
  makerName: { color: colors.text, fontSize: 17, marginTop: 8 },
  recommendTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 20,
    marginTop: 40,
    marginBottom: 5,
  },
  recommendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    justifyContent: 'space-between',
  },
  back: { alignSelf: 'center', alignItems: 'center', marginTop: 20 },
  backText: { color: colors.muted, fontSize: 8 },
});
