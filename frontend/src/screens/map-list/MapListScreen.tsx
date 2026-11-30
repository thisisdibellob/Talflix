import React, { useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useMemberMaps } from '../../app/providers/MemberMapsProvider';
import { CategoryGauge } from '../../components/CategoryGauge';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { genreOptions, optionLabel } from '../../constants/catalog';
import { colors } from '../../constants/theme';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useGridLayout } from '../../hooks/useGridLayout';
import { useNearEndLoader } from '../../hooks/useNearEndLoader';
import { usePagedList } from '../../hooks/usePagedList';
import { getCreatorMaps } from '../../services/content/contentService';
import {
  searchByCategory,
  type SearchCategoryFilters,
} from '../../services/search/searchService';
import type {
  Genre,
  MapCategoryFilter,
  SimpleMapInfo,
} from '../../types/content';

type Props = RootStackScreenProps<'MapList'>;

const SCREEN_HEADER_HEIGHT = 72;
const END_REACHED_THRESHOLD = 0.5;

function mapKey(map: SimpleMapInfo) {
  return map.uuid;
}

function searchFilters(
  category: MapCategoryFilter | undefined,
  genre: Genre | undefined,
): SearchCategoryFilters | null {
  if (genre) {
    return { genres: [genre] };
  }
  return category ? { [category.type]: category.value, genres: [] } : null;
}

/**
 * 맵 그리드 목록. 대상에 따라 네 가지로 동작한다.
 * - 찜/좋아요: 이미 가진 목록을 최근 추가 순으로 보여 준다.
 * - 제작자: 서버에서 전체 목록을 받아 온다.
 * - 카테고리/장르: 카테고리 검색 결과를 페이지 단위로 이어 받는다.
 */
export function MapListScreen({ navigation, route }: Props) {
  const params = route.params;
  const creator = params.kind === 'creator' ? params.creator : undefined;
  const category = params.kind === 'category' ? params.category : undefined;
  const genre = params.kind === 'genre' ? params.genre : undefined;
  const isRemote = Boolean(creator || category || genre);

  const { favorites, likes } = useMemberMaps();
  const { columns, cardWidth } = useGridLayout();
  const creatorMaps = useAsyncData(
    creator ? () => getCreatorMaps(creator) : null,
    [creator],
  );

  const fetchPage = useMemo(() => {
    const filters = searchFilters(category, genre);
    return filters
      ? (page: number, signal?: AbortSignal) =>
          searchByCategory(filters, page, signal)
      : null;
  }, [category, genre]);
  const pagedMaps = usePagedList({ fetchPage, keyOf: mapKey });
  const nearEnd = useNearEndLoader(pagedMaps.loadNext, END_REACHED_THRESHOLD);

  const loading = creator ? creatorMaps.loading : pagedMaps.loading;
  const failed = creator ? creatorMaps.failed : pagedMaps.error !== null;
  const savedMaps = params.kind === 'like' ? likes : favorites;
  const items = loading
    ? []
    : creator
    ? creatorMaps.data ?? []
    : isRemote
    ? pagedMaps.items
    : [...savedMaps].reverse();
  const title = genre
    ? optionLabel(genreOptions, genre)
    : params.kind === 'like'
    ? '좋아요 리스트'
    : '내가 찜한 리스트';

  const contentHeaderHeight = creator ? 265 : category ? 170 : 74;
  const headerHeight = SCREEN_HEADER_HEIGHT + contentHeaderHeight;
  const listIdentity = [
    creator ?? category?.type ?? params.kind,
    category?.value ?? genre,
    columns,
  ].join(':');

  // 아래로 스크롤하면 헤더가 숨고, 위로 올리면 다시 나타난다.
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useMemo(() => {
    const nonNegativeScrollY = scrollY.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolateLeft: 'clamp',
      extrapolateRight: 'extend',
    });

    return Animated.diffClamp(nonNegativeScrollY, 0, headerHeight).interpolate({
      inputRange: [0, headerHeight],
      outputRange: [0, -(headerHeight + 2)],
      extrapolate: 'clamp',
    });
  }, [headerHeight, scrollY]);

  useEffect(() => {
    scrollY.setValue(0);
  }, [listIdentity, scrollY]);

  return (
    <View style={styles.screen}>
      <View style={styles.listArea} onLayout={nearEnd.onLayout}>
        <Animated.FlatList
          key={listIdentity}
          data={items}
          keyExtractor={(item, index) =>
            [item.uuid || item.title, index].join(':')
          }
          numColumns={columns}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.list, { paddingTop: headerHeight }]}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true, listener: nearEnd.onScroll },
          )}
          onContentSizeChange={nearEnd.onContentSizeChange}
          onMomentumScrollEnd={nearEnd.onMomentumScrollEnd}
          onScrollEndDrag={nearEnd.onScrollEndDrag}
          onEndReached={pagedMaps.loadNext}
          onEndReachedThreshold={END_REACHED_THRESHOLD}
          scrollEventThrottle={16}
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          renderItem={({ item }) => (
            <SimpleMapCard
              width={cardWidth}
              map={item}
              onPress={map => navigation.navigate('Detail', { uuid: map.uuid })}
            />
          )}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator style={styles.loading} color={colors.point} />
            ) : (
              <Text style={styles.empty}>
                {failed
                  ? creator
                    ? '제작자의 맵을 불러올 수 없습니다.'
                    : '맵 목록을 불러올 수 없습니다.'
                  : isRemote
                  ? '등록된 콘텐츠가 없습니다.'
                  : '저장된 콘텐츠가 없습니다.'}
              </Text>
            )
          }
          ListFooterComponent={
            pagedMaps.loadMoreError ? (
              <Text style={styles.footer}>{pagedMaps.loadMoreError}</Text>
            ) : pagedMaps.loadingMore ? (
              <ActivityIndicator style={styles.footer} color={colors.point} />
            ) : null
          }
        />
        <Animated.View
          style={[
            styles.scrollHeader,
            {
              height: headerHeight,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          <ScreenHeader title="" onBack={navigation.goBack} />
          {(!isRemote || genre) && <Text style={styles.title}>{title}</Text>}
          {creator && (
            <View style={styles.creatorHeader}>
              <View style={styles.avatar} />
              <Text style={styles.creatorName}>{creator}</Text>
            </View>
          )}
          {category && (
            <View style={styles.categoryHeader}>
              <CategoryGauge category={category} size="large" />
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  listArea: { flex: 1 },
  scrollHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  // 카드마다 오른쪽 여백 10이 있어, 오른쪽을 그만큼 줄여야 좌우가 같아진다.
  list: { paddingLeft: 20, paddingRight: 10, paddingBottom: 80 },
  row: { justifyContent: 'space-between' },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 20,
    marginTop: 35,
    marginBottom: 15,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 80 },
  loading: { marginTop: 80 },
  footer: { color: colors.muted, textAlign: 'center', marginVertical: 20 },
  creatorHeader: { alignItems: 'center', height: 200, marginBottom: 65 },
  avatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.surface,
  },
  creatorName: { color: colors.text, fontSize: 20, marginTop: 12 },
  categoryHeader: {
    alignItems: 'center',
    height: 135,
    marginBottom: 35,
    paddingTop: 20,
  },
});
