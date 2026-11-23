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
import { useNavigation } from '@react-navigation/native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { colors } from '../../constants/theme';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { CreatorCard } from '../../components/CreatorCard';
import type { SimpleMapInfo } from '../../services/content/contentService';
import {
  searchByCategory,
  searchByCreator,
  searchByName,
  type SearchCategoryFilters,
  type SearchGenre,
  type SearchPage,
  type SimpleCreatorInfo,
} from '../../services/search/searchService';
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

type SearchTab = 'content' | 'creator';
type SearchResultItem = SimpleMapInfo | SimpleCreatorInfo;

function isCreatorResult(item: SearchResultItem): item is SimpleCreatorInfo {
  return !('uuid' in item);
}
const END_REACHED_THRESHOLD = 0.4;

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

export function SearchScreen() {
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const navigation = useNavigation<any>();
  const listRef = useRef<FlatList<SearchResultItem[]>>(null);
  const searchGeneration = useRef(0);
  const loadingMoreRef = useRef(false);
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 4 : 2;
  const cardWidth = (width - 40 - (columns - 1) * 10) / columns;

  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('content');
  const [filters, setFilters] = useState<SearchCategoryFilters>(emptyFilters);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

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

  const requestPage = useCallback(
    (page: number, signal?: AbortSignal): Promise<SearchPage<SearchResultItem>> => {
      if (hasFilter) {
        return searchByCategory(filters, page, signal);
      }

      if (tab === 'creator') {
        return searchByCreator(query, page, signal);
      }

      return searchByName(query, page, signal);
    },
    [filters, hasFilter, query, tab],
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

    if (!searchEnabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const delay = hasFilter ? 0 : 300;
    const timer = setTimeout(() => {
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
  }, [hasFilter, requestPage, searchEnabled]);

  const loadNextPage = useCallback(() => {
    if (
      !searchEnabled ||
      loading ||
      !hasNextPage ||
      loadingMoreRef.current
    ) {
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
        setResults(previous => {
          const byKey = new Map(
            previous.map((map, index) => [getListMergeKey(map, index), map]),
          );
          response.content.forEach((map, index) =>
            byKey.set(
              getListMergeKey(map, previous.length + index),
              map,
            ),
          );
          return [...byKey.values()];
        });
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
  }, [
    currentPage,
    hasNextPage,
    loading,
    requestPage,
    searchEnabled,
  ]);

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
    <K extends SingleFilterKey>(
      key: K,
      value: SearchCategoryFilters[K],
    ) => {
      Keyboard.dismiss();
      setTab('content');
      setQuery('');
      setFilters(previous => ({ ...previous, [key]: value }));
    },
    [],
  );

  const toggleGenre = useCallback((genre: SearchGenre) => {
    Keyboard.dismiss();
    setTab('content');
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
      setTab('content');
      setQuery('');
      setFilters(next);
    },
    [filters],
  );

  const openItem = (item: SearchResultItem) =>
    isCreatorResult(item)
      ? navigation.navigate('MyList', { creator: item.creator })
      : navigation.navigate('Detail', { uuid: item.uuid });

  const getListMergeKey = (item: SearchResultItem, index: number) => {
    if (isCreatorResult(item)) {
      return item.thumbnailUrl
        ? `thumb:${item.thumbnailUrl}`
        : `index:${index}`;
    }
    const title = item.title?.trim();
    return item.uuid || (title ? `title:${title}` : `index:${index}`);
  };

  const getMapKey = (item: SearchResultItem, index: number) => {
    const id = getListMergeKey(item, index);
    return `${id}-${index}`;
  };

  const rows = useMemo(() => {
    const chunks: SearchResultItem[][] = [];
    for (let i = 0; i < results.length; i += columns) {
      chunks.push(results.slice(i, i + columns));
    }
    return chunks;
  }, [results, columns]);

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: contentPaddingBottom + 60 },
        ]}
        data={rows}
        keyExtractor={(row, index) =>
          row.map((map, i) => getMapKey(map, index * columns + i)).join('|')
        }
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
            {row.map((item, i) =>
              isCreatorResult(item) ? (
                <CreatorCard
                  key={getMapKey(item, rowIndex * columns + i)}
                  creator={item}
                  onPress={openItem}
                  width={cardWidth}
                />
              ) : (
                <SimpleMapCard
                  key={getMapKey(item, rowIndex * columns + i)}
                  map={item}
                  onPress={openItem}
                  width={cardWidth}
                />
              ),
            )}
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
            {searchEnabled && (
              <Text style={styles.resultCount}>
                검색 결과 {totalElements}개
              </Text>
            )}
            {!hasFilter && (
              <View style={styles.tabs}>
                <Pressable
                  onPress={() => setTab('content')}
                  style={[styles.tab, tab === 'content' && styles.activeTab]}
                >
                  <Text style={styles.tabText}>제목</Text>
                </Pressable>
                <Pressable
                  onPress={() => setTab('creator')}
                  style={[styles.tab, tab === 'creator' && styles.activeTab]}
                >
                  <Text style={styles.tabText}>제작자</Text>
                </Pressable>
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          searchEnabled && !loading ? (
            <Text style={styles.empty}>
              {errorMessage ?? '검색 결과가 없습니다.'}
            </Text>
          ) : null
        }
        ListFooterComponent={
          loading || loadingMore ? (
            <Text style={styles.loading}>검색 중...</Text>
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
  resetChipText: { color: colors.secondaryText, fontSize: 13, fontWeight: '600' },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  tab: {
    width: 110,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    alignItems: 'center',
  },
  activeTab: { borderBottomColor: colors.muted },
  tabText: { color: colors.text, fontSize: 14 },
  resultCount: {
    color: colors.secondaryText,
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 20,
  },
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
