import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { colors } from '../../constants/theme';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import {
  searchByCategory,
  searchByCreator,
  searchByName,
  type SearchCategoryFilters,
  type SearchPage,
} from '../../services/search/searchService';
import type {
  Genre,
  SimpleCreatorInfo,
  SimpleMapInfo,
} from '../../types/content';
import {
  SearchFilterSheet,
  difficultyOptions,
  genreOptions,
  optionLabel,
  originOptions,
  playtimeOptions,
  qualityOptions,
  type SingleFilterKey,
} from './SearchFilterSheet';
import {
  CreatorAvatar,
  SectionTitle,
  TopResultCard,
} from './SearchResultSections';

const END_REACHED_THRESHOLD = 0.4;
// The creator row is a preview; from this many matches on, "전체 보기" opens
// the full list (a phone row shows about 4–5 avatars at once).
const CREATOR_SEE_ALL_MIN = 6;
const CREATOR_PREVIEW_COUNT = 10;

function emptyFilters(): SearchCategoryFilters {
  return { genres: [] };
}

function sameFilters(a: SearchCategoryFilters, b: SearchCategoryFilters) {
  return (
    a.quality === b.quality &&
    a.difficulty === b.difficulty &&
    a.playtime === b.playtime &&
    a.origin === b.origin &&
    a.genres.length === b.genres.length &&
    a.genres.every(genre => b.genres.includes(genre))
  );
}

type AppliedFilter = { key: string; label: string; onRemove: () => void };

function mapMergeKey(map: SimpleMapInfo, index: number) {
  const title = map.title?.trim();
  return map.uuid || (title ? `title:${title}` : `index:${index}`);
}

function creatorMergeKey(creator: SimpleCreatorInfo, index: number) {
  return creator.creator || creator.thumbnailUrl || `index:${index}`;
}

/** Appends a page while dropping items already in the list. */
function mergePage<T>(
  previous: T[],
  next: T[],
  keyOf: (item: T, index: number) => string,
) {
  const byKey = new Map(
    previous.map((item, index) => [keyOf(item, index), item]),
  );
  next.forEach((item, index) =>
    byKey.set(keyOf(item, previous.length + index), item),
  );
  return [...byKey.values()];
}

export function SearchScreen() {
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const navigation = useMainTabNavigation();
  const listRef = useRef<FlatList<SimpleMapInfo[]>>(null);
  const searchGeneration = useRef(0);
  const loadingMoreRef = useRef(false);
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchCategoryFilters>(emptyFilters);
  const [results, setResults] = useState<SimpleMapInfo[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  // Creator matches, shown as their own section next to the map results.
  // Only fetched for a text query; category filters don't apply to creators.
  const [creators, setCreators] = useState<SimpleCreatorInfo[]>([]);
  const [creatorTotal, setCreatorTotal] = useState(0);
  const [creatorsLoading, setCreatorsLoading] = useState(false);

  const hasFilter = useMemo(
    () =>
      Boolean(
        filters.quality ||
          filters.difficulty ||
          filters.playtime ||
          filters.origin ||
          filters.genres.length > 0,
      ),
    [filters],
  );
  const searchEnabled = hasFilter || query.trim().length > 0;

  const textSearch = !hasFilter && searchEnabled;

  const requestPage = useCallback(
    (page: number, signal?: AbortSignal): Promise<SearchPage<SimpleMapInfo>> =>
      hasFilter
        ? searchByCategory(filters, page, signal)
        : searchByName(query, page, signal),
    [filters, hasFilter, query],
  );

  useEffect(() => {
    const generation = ++searchGeneration.current;
    loadingMoreRef.current = false;
    setResults([]);
    setCurrentPage(0);
    setTotalElements(0);
    setHasNextPage(false);
    setLoadingMore(false);
    setErrorMessage(null);
    setCreators([]);
    setCreatorTotal(0);
    setCreatorsLoading(false);

    if (!searchEnabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const withCreators = !hasFilter;
    if (withCreators) {
      setCreatorsLoading(true);
    }
    const delay = hasFilter ? 0 : 300;
    const timer = setTimeout(() => {
      if (withCreators) {
        // Failure here only hides the creator section; map results and their
        // error message are handled separately below.
        searchByCreator(query, 0, controller.signal)
          .then(response => {
            if (searchGeneration.current !== generation) {
              return;
            }
            setCreators(response.content.slice(0, CREATOR_PREVIEW_COUNT));
            setCreatorTotal(response.totalElements);
          })
          .catch(() => {})
          .finally(() => {
            if (searchGeneration.current === generation) {
              setCreatorsLoading(false);
            }
          });
      }

      requestPage(0, controller.signal)
        .then(response => {
          if (searchGeneration.current !== generation) {
            return;
          }
          setResults(response.content);
          setCurrentPage(response.number);
          setTotalElements(response.totalElements);
          setHasNextPage(!response.last);
        })
        .catch(error => {
          if (searchGeneration.current !== generation) {
            return;
          }
          setErrorMessage(
            error instanceof Error
              ? error.message
              : '검색 결과를 불러오지 못했습니다.',
          );
        })
        .finally(() => {
          if (searchGeneration.current === generation) {
            setLoading(false);
          }
        });
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
      if (searchGeneration.current === generation) {
        searchGeneration.current += 1;
      }
    };
  }, [hasFilter, query, requestPage, searchEnabled]);

  const loadNextPage = useCallback(() => {
    if (!searchEnabled || loading || !hasNextPage || loadingMoreRef.current) {
      return;
    }

    const generation = searchGeneration.current;
    const nextPage = currentPage + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);

    requestPage(nextPage)
      .then(response => {
        if (searchGeneration.current !== generation) {
          return;
        }
        setResults(previous =>
          mergePage(previous, response.content, mapMergeKey),
        );
        setCurrentPage(response.number);
        setTotalElements(response.totalElements);
        setHasNextPage(!response.last);
      })
      .catch(error => {
        if (searchGeneration.current === generation) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : '다음 검색 결과를 불러오지 못했습니다.',
          );
        }
      })
      .finally(() => {
        if (searchGeneration.current === generation) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      });
  }, [currentPage, hasNextPage, loading, requestPage, searchEnabled]);

  // FlatList의 onEndReached는 빠른 스크롤 시 마지막 행이 렌더되기 전에 바닥에 도달하면
  // 이후 스크롤 이벤트가 없을 때 다시 검사하지 않으므로, 바닥 근처 여부를 직접 재확인한다.
  const scrollMetrics = useRef({ offset: 0, visible: 0, content: 0 });

  const loadNextPageIfNearEnd = useCallback(() => {
    const { offset, visible, content } = scrollMetrics.current;
    if (visible === 0 || content === 0) {
      return;
    }
    const distanceFromEnd = content - visible - offset;
    if (distanceFromEnd <= visible * END_REACHED_THRESHOLD) {
      loadNextPage();
    }
  }, [loadNextPage]);

  const updateFilter = useCallback(
    <K extends SingleFilterKey>(key: K, value: SearchCategoryFilters[K]) => {
      Keyboard.dismiss();
      setQuery('');
      setFilters(previous => ({ ...previous, [key]: value }));
    },
    [],
  );

  const toggleGenre = useCallback((genre: Genre) => {
    Keyboard.dismiss();
    setQuery('');
    setFilters(previous => ({
      ...previous,
      genres: previous.genres.includes(genre)
        ? previous.genres.filter(value => value !== genre)
        : [...previous.genres, genre],
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(emptyFilters());
  }, []);

  const openFilterSheet = useCallback(() => {
    Keyboard.dismiss();
    setFilterSheetOpen(true);
  }, []);

  const appliedFilters = useMemo<AppliedFilter[]>(() => {
    const applied: AppliedFilter[] = filters.genres.map(genre => ({
      key: `genre:${genre}`,
      label: optionLabel(genreOptions, genre),
      onRemove: () => toggleGenre(genre),
    }));
    if (filters.difficulty) {
      applied.push({
        key: 'difficulty',
        label: optionLabel(difficultyOptions, filters.difficulty),
        onRemove: () => updateFilter('difficulty', undefined),
      });
    }
    if (filters.playtime) {
      applied.push({
        key: 'playtime',
        label: optionLabel(playtimeOptions, filters.playtime),
        onRemove: () => updateFilter('playtime', undefined),
      });
    }
    if (filters.quality) {
      applied.push({
        key: 'quality',
        label: optionLabel(qualityOptions, filters.quality),
        onRemove: () => updateFilter('quality', undefined),
      });
    }
    if (filters.origin) {
      applied.push({
        key: 'origin',
        label: optionLabel(originOptions, filters.origin),
        onRemove: () => updateFilter('origin', undefined),
      });
    }
    return applied;
  }, [filters, toggleGenre, updateFilter]);

  // The sheet edits a draft; this is the single point where it's applied,
  // so one "결과 보기" press makes at most one search request.
  const applySheetFilters = useCallback(
    (next: SearchCategoryFilters) => {
      setFilterSheetOpen(false);
      if (sameFilters(filters, next)) {
        return;
      }
      Keyboard.dismiss();
      setQuery('');
      setFilters(next);
    },
    [filters],
  );

  const openMap = useCallback(
    (map: SimpleMapInfo) => navigation.navigate('Detail', { uuid: map.uuid }),
    [navigation],
  );
  const openCreator = useCallback(
    (creator: SimpleCreatorInfo) =>
      navigation.navigate('MapList', {
        kind: 'creator',
        creator: creator.creator,
      }),
    [navigation],
  );

  // For a text query the first map is promoted to a large card and
  // the grid continues from the second one. Filter results have no ranking
  // worth highlighting, so they stay a plain grid.
  const topResult = textSearch ? results[0] : undefined;
  // While more pages are coming, only render whole rows: an odd leftover
  // (e.g. 19 after the top card takes one of 20) would sit alone on the last
  // row and then jump once the next page fills it in. The held-back maps
  // aren't dropped — they lead the grid once the next page arrives. On the
  // last page, or if loading the next one failed, everything is shown.
  const gridMaps = useMemo(() => {
    const maps = topResult ? results.slice(1) : results;
    if (!hasNextPage || errorMessage) {
      return maps;
    }
    return maps.slice(0, Math.floor(maps.length / columns) * columns);
  }, [columns, errorMessage, hasNextPage, results, topResult]);

  const rows = useMemo(() => {
    const chunks: SimpleMapInfo[][] = [];
    for (let i = 0; i < gridMaps.length; i += columns) {
      chunks.push(gridMaps.slice(i, i + columns));
    }
    return chunks;
  }, [gridMaps, columns]);

  const rowKey = (row: SimpleMapInfo[], rowIndex: number) =>
    row
      .map(
        (map, i) => `${mapMergeKey(map, rowIndex * columns + i)}-${rowIndex}`,
      )
      .join('|');

  const searchSettled = searchEnabled && !loading && !creatorsLoading;
  const nothingFound =
    searchSettled && results.length === 0 && creators.length === 0;

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: contentPaddingBottom + 60 },
        ]}
        data={rows}
        keyExtractor={rowKey}
        onEndReached={loadNextPage}
        onEndReachedThreshold={END_REACHED_THRESHOLD}
        onScroll={({ nativeEvent }) => {
          scrollMetrics.current = {
            offset: nativeEvent.contentOffset.y,
            visible: nativeEvent.layoutMeasurement.height,
            content: nativeEvent.contentSize.height,
          };
          setShowScrollTop(nativeEvent.contentOffset.y > 500);
        }}
        onLayout={({ nativeEvent }) => {
          scrollMetrics.current.visible = nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, height) => {
          scrollMetrics.current.content = height;
          loadNextPageIfNearEnd();
        }}
        onMomentumScrollEnd={loadNextPageIfNearEnd}
        onScrollEndDrag={loadNextPageIfNearEnd}
        scrollEventThrottle={100}
        renderItem={({ item: row, index: rowIndex }) => (
          <View style={styles.gridRow}>
            {row.map((map, i) => (
              <SimpleMapCard
                key={mapMergeKey(map, rowIndex * columns + i)}
                map={map}
                onPress={openMap}
                width={cardWidth}
              />
            ))}
          </View>
        )}
        ListHeaderComponent={
          <>
            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <LegacyIcon name="search" size={24} color={colors.muted} />
                <TextInput
                  value={query}
                  onChangeText={text => {
                    setQuery(text);
                    setFilters(emptyFilters());
                  }}
                  placeholder="제목 또는 제작자로 검색하기"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                  returnKeyType="search"
                />
                {query.length > 0 && (
                  <Pressable
                    onPress={() => setQuery('')}
                    style={styles.clear}
                    accessibilityRole="button"
                    accessibilityLabel="검색어 지우기"
                  >
                    <LegacyIcon name="close" size={20} color={colors.muted} />
                  </Pressable>
                )}
              </View>
              <Pressable
                onPress={openFilterSheet}
                style={[
                  styles.filterButton,
                  hasFilter && styles.filterButtonActive,
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  hasFilter
                    ? `필터 ${appliedFilters.length}개 적용됨`
                    : '필터 열기'
                }
              >
                <MaterialIcons
                  name="tune"
                  size={22}
                  color={hasFilter ? colors.point : colors.text}
                />
                {hasFilter && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>
                      {appliedFilters.length}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
            {hasFilter && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.appliedChips}
              >
                {appliedFilters.map(filter => (
                  <Pressable
                    key={filter.key}
                    onPress={filter.onRemove}
                    style={styles.appliedChip}
                    accessibilityRole="button"
                    accessibilityLabel={`${filter.label} 필터 해제`}
                  >
                    <Text style={styles.appliedChipText}>{filter.label}</Text>
                    <LegacyIcon name="close" size={14} color="#0B2A16" />
                  </Pressable>
                ))}
                <Pressable
                  onPress={resetFilters}
                  style={styles.resetChip}
                  accessibilityRole="button"
                >
                  <Text style={styles.resetChipText}>초기화</Text>
                </Pressable>
              </ScrollView>
            )}
            {topResult && (
              <View style={styles.topResult}>
                <TopResultCard map={topResult} onPress={openMap} />
              </View>
            )}
            {creators.length > 0 && (
              <>
                <SectionTitle
                  title="제작자"
                  count={creatorTotal}
                  actionLabel={
                    creatorTotal >= CREATOR_SEE_ALL_MIN
                      ? '전체 보기'
                      : undefined
                  }
                  onAction={() =>
                    navigation.navigate('CreatorSearchResults', { query })
                  }
                />
                <FlatList
                  horizontal
                  data={creators}
                  keyExtractor={creatorMergeKey}
                  renderItem={({ item }) => (
                    <CreatorAvatar creator={item} onPress={openCreator} />
                  )}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.creatorRow}
                />
              </>
            )}
            {gridMaps.length > 0 && (
              // Count is all matching maps, including the one shown on top.
              <SectionTitle title="맵" count={totalElements} />
            )}
          </>
        }
        ListFooterComponent={
          loading || loadingMore ? (
            <Text style={styles.loading}>검색 중...</Text>
          ) : nothingFound || (searchSettled && errorMessage) ? (
            <Text style={styles.empty}>
              {errorMessage ?? '검색 결과가 없습니다.'}
            </Text>
          ) : null
        }
      />
      {showScrollTop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="검색 화면 최상단으로 이동"
          style={[styles.scrollTopButton, { bottom: contentPaddingBottom }]}
          onPress={() =>
            listRef.current?.scrollToOffset({ offset: 0, animated: true })
          }
        >
          <LegacyIcon name="up" size={28} color={colors.background} />
        </Pressable>
      )}
      <SearchFilterSheet
        visible={filterSheetOpen}
        filters={filters}
        onClose={() => setFilterSheetOpen(false)}
        onApply={applySheetFilters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 130 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 70,
    marginHorizontal: 20,
  },
  searchBox: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
    gap: 10,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: {
    width: 40,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    borderWidth: 1.5,
    borderColor: colors.point,
  },
  filterBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: '#0B2A16', fontSize: 11, fontWeight: '800' },
  appliedChips: {
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingLeft: 12,
    paddingRight: 9,
    borderRadius: 16,
    backgroundColor: colors.point,
  },
  appliedChipText: { color: '#0B2A16', fontSize: 13, fontWeight: '700' },
  resetChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3B3D45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetChipText: {
    color: colors.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  topResult: { marginTop: 20 },
  creatorRow: { gap: 8, paddingHorizontal: 14 },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 50 },
  loading: {
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 24,
  },
  scrollTopButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
