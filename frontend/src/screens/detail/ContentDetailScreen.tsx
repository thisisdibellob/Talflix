import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import {
  useMemberMaps,
  useMemberMapsStore,
} from '../../app/providers/MemberMapsProvider';
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { colors } from '../../constants/theme';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError } from '../../services/api/apiClient';
import {
  downloadEscapeMap,
  getEscapeMapDetail,
} from '../../services/content/contentService';
import { needsCellularConfirm } from '../../services/download/downloadPreferences';
import type { EscapeMapDetail, SimpleMapInfo } from '../../types/content';
import { CategorySummary } from './components/CategorySummary';
import { ImageCarousel } from './components/ImageCarousel';
import { MapHeading } from './components/MapHeading';
import { MapInfoCard } from './components/MapInfoCard';
import { ReactionBar } from './components/ReactionBar';

type Props = RootStackScreenProps<'Detail'>;

function toSimpleMap(detail: EscapeMapDetail): SimpleMapInfo {
  return {
    uuid: detail.uuid,
    title: detail.title,
    thumbnailUrl: detail.imageUrls[0] ?? '',
  };
}

export function ContentDetailScreen({ navigation, route }: Props) {
  const uuid = route.params.uuid;
  const memberMaps = useMemberMapsStore();
  const { data: detail, loading } = useAsyncData(
    () => getEscapeMapDetail(uuid),
    [uuid],
    {
      // 상세 응답의 찜/좋아요 여부가 가장 최신이므로 목록 상태에 반영한다.
      onSuccess: response =>
        memberMaps.syncConfirmed(
          toSimpleMap(response),
          response.isLike,
          response.isFavorite,
        ),
    },
  );

  if (loading) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator color={colors.point} />
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Text style={styles.missing}>콘텐츠를 불러올 수 없습니다.</Text>
      </View>
    );
  }

  // key로 맵이 바뀔 때 화면 내부 상태(좋아요 수, 캐러셀 위치 등)를 초기화한다.
  return (
    <DetailContent key={detail.uuid} detail={detail} navigation={navigation} />
  );
}

function DetailContent({
  detail,
  navigation,
}: {
  detail: EscapeMapDetail;
  navigation: Props['navigation'];
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { favorites, likes, setFavorite, setLike } = useMemberMaps();
  const [likeCount, setLikeCount] = useState(detail.likeCount);
  const [isDownloading, setIsDownloading] = useState(false);

  const mapInfo = toSimpleMap(detail);
  const favorite = favorites.some(item => item.uuid === detail.uuid);
  const liked = likes.some(item => item.uuid === detail.uuid);

  const toggleLike = () => {
    const nextLiked = !liked;
    setLike(mapInfo, nextLiked);
    setLikeCount(previous => Math.max(0, previous + (nextLiked ? 1 : -1)));
  };

  const download = async () => {
    if (isDownloading) {
      return;
    }

    const confirmCellular = await needsCellularConfirm().catch(() => false);
    if (confirmCellular) {
      Alert.alert(
        'Wi-Fi에 연결되어 있지 않습니다',
        '모바일 데이터로 받을까요?',
        [
          { text: '취소', style: 'cancel' },
          { text: '받기', onPress: () => startDownload() },
        ],
      );
      return;
    }

    await startDownload();
  };

  const startDownload = async () => {
    setIsDownloading(true);
    try {
      const result = await downloadEscapeMap(detail.uuid);
      if (result.savedTo === 'ios-files') {
        Alert.alert(
          '다운로드 완료',
          '파일 앱의 "나의 iPhone → Talflix"에서 맵 파일을 확인할 수 있습니다.',
        );
      }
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
      message: `탈플릭스 탈출맵 ${
        detail.title
      }\nhttps://talflix.com/post?uuid=${encodeURIComponent(detail.uuid)}`,
    });

  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      <ImageCarousel imageUrls={detail.imageUrls} />

      <MapHeading
        title={detail.title}
        downloadCount={detail.downloadCount}
        genres={detail.genres}
        onPressGenre={genre =>
          navigation.navigate('MapList', { kind: 'genre', genre })
        }
      />

      <CategorySummary
        detail={detail}
        onPressCategory={category =>
          navigation.navigate('MapList', { kind: 'category', category })
        }
      />

      <Pressable
        accessibilityRole="button"
        style={[styles.download, isDownloading && styles.downloadDisabled]}
        onPress={download}
        disabled={isDownloading}
      >
        <LegacyIcon name="download" size={22} color={colors.black} />
        <Text style={styles.downloadText}>
          {isDownloading ? '다운로드 중...' : '다운로드'}
        </Text>
      </Pressable>

      <ReactionBar
        favorite={favorite}
        liked={liked}
        likeCount={likeCount}
        onToggleFavorite={() => setFavorite(mapInfo, !favorite)}
        onToggleLike={toggleLike}
        onShare={share}
      />

      <MapInfoCard
        detail={detail}
        onPressCreator={() =>
          navigation.navigate('MapList', {
            kind: 'creator',
            creator: detail.creator,
          })
        }
      />

      <Text style={styles.recommendTitle}>추천작</Text>
      <View style={styles.recommendGrid}>
        {detail.recommendMaps.map(map => (
          <SimpleMapCard
            key={map.uuid}
            map={map}
            width={(width - 50) / 2}
            onPress={() => navigation.push('Detail', { uuid: map.uuid })}
          />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
        hitSlop={8}
        style={[styles.back, { top: insets.top + 4 }]}
        onPress={navigation.goBack}
      >
        <LegacyIcon name="back" size={22} color={colors.text} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 80 },
  missing: { color: colors.text, textAlign: 'center' },
  download: {
    height: 56,
    marginHorizontal: 20,
    marginTop: 28,
    borderRadius: 10,
    backgroundColor: colors.point,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadDisabled: { opacity: 0.6 },
  downloadText: { color: colors.black, fontSize: 16, fontWeight: '700' },
  recommendTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 32,
    marginLeft: 20,
  },
  recommendGrid: {
    marginTop: 14,
    marginLeft: 20,
    marginRight: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  back: {
    position: 'absolute',
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(23, 23, 27, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
