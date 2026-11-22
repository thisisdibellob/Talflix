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
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { CreatorCard } from '../../components/CreatorCard';
import type { SimpleMapInfo } from '../../services/content/contentService';
import {
  searchByCategory,
  searchByCreator,
  searchByName,
  type SearchCategoryFilters,
  type SearchDifficulty,
  type SearchGenre,
  type SearchOrigin,
  type SearchPage,
  type SearchPlaytime,
  type SearchQuality,
  type SimpleCreatorInfo,
} from '../../services/search/searchService';

type SearchTab = 'content' | 'creator';
type SearchResultItem = SimpleMapInfo | SimpleCreatorInfo;

function isCreatorResult(item: SearchResultItem): item is SimpleCreatorInfo {
  return !('uuid' in item);
}
type FilterOption<T extends string> = { label: string; value: T };

const END_REACHED_THRESHOLD = 0.4;

const qualityOptions: FilterOption<SearchQuality>[] = [
  { label: 'basic', value: 'BASIC' },
  { label: 'standard', value: 'STANDARD' },
  { label: 'good', value: 'GOOD' },
  { label: 'excellent', value: 'EXCELLENT' },
  { label: 'masterpiece', value: 'MASTERPIECE' },
];
const difficultyOptions: FilterOption<SearchDifficulty>[] = [
  { label: '쉬움', value: 'EASY' },
  { label: '보통', value: 'NORMAL' },
  { label: '어려움', value: 'HARD' },
];
const playtimeOptions: FilterOption<SearchPlaytime>[] = [
  { label: '5분 이하', value: 'TIME_5M' },
  { label: '10분', value: 'TIME_10M' },
  { label: '15분', value: 'TIME_15M' },
  { label: '20분', value: 'TIME_20M' },
  { label: '30분', value: 'TIME_30M' },
  { label: '40분', value: 'TIME_40M' },
  { label: '1시간', value: 'TIME_1H' },
  { label: '1시간 30분', value: 'TIME_1H30M' },
  { label: '2시간', value: 'TIME_2H' },
  { label: '3시간 이상', value: 'TIME_3H' },
];
const originOptions: FilterOption<SearchOrigin>[] = [
  { label: '한국', value: 'DOMESTIC' },
  { label: '해외', value: 'FOREIGN' },
];
const genreOptions: FilterOption<SearchGenre>[] = [
  { label: '점프', value: 'JUMP' },
  { label: '미로', value: 'MAZE' },
  { label: '플래포머', value: 'PLATFORMER' },
  { label: '스토리', value: 'STORY' },
  { label: '퍼즐', value: 'PUZZLE' },
  { label: '액션', value: 'ACTION' },
  { label: '어드벤쳐', value: 'ADVENTURE' },
  { label: '드로퍼', value: 'DROPPER' },
  { label: '생존', value: 'SURVIVAL' },
  { label: '공포', value: 'HORROR' },
  { label: '멀티', value: 'MULTI' },
  { label: '오픈월드', value: 'OPENWORLD' },
];

function emptyFilters(): SearchCategoryFilters {
  return { genres: [] };
}

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: FilterOption<T>[];
  value?: T;
  onChange: (value?: T) => void;
}) {
  return (
    <View style={styles.filterRow}>
      <Text
        style={[
          styles.filterLabel,
          label === '플레이타임' && styles.longFilterLabel,
        ]}
      >
        {label}   :
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {options.map(option => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(selected ? undefined : option.value)}
              style={[styles.chip, selected && styles.selectedChip]}
            >
              <Text style={styles.chipText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function GenreChipGroup({
  values,
  onToggle,
}: {
  values: SearchGenre[];
  onToggle: (value: SearchGenre) => void;
}) {
  return (
    <View style={styles.filterRow}>
      <Text style={styles.filterLabel}>장르   :</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {genreOptions.map(option => {
          const selected = values.includes(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => onToggle(option.value)}
              style={[styles.chip, selected && styles.selectedChip]}
            >
              <Text style={styles.chipText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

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
    <K extends Exclude<keyof SearchCategoryFilters, 'genres'>>(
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
            <View style={styles.searchBox}>
              <LegacyIcon name="search" size={30} color={colors.background} />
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
                <Pressable onPress={() => setQuery('')} style={styles.clear}>
                  <LegacyIcon
                    name="close"
                    size={25}
                    color={colors.background}
                  />
                </Pressable>
              )}
            </View>
            <View style={styles.filters}>
              <ChipGroup
                label="퀄리티"
                options={qualityOptions}
                value={filters.quality}
                onChange={value => updateFilter('quality', value)}
              />
              <ChipGroup
                label="난이도"
                options={difficultyOptions}
                value={filters.difficulty}
                onChange={value => updateFilter('difficulty', value)}
              />
              <ChipGroup
                label="플레이타임"
                options={playtimeOptions}
                value={filters.playtime}
                onChange={value => updateFilter('playtime', value)}
              />
              <ChipGroup
                label="원산지"
                options={originOptions}
                value={filters.origin}
                onChange={value => updateFilter('origin', value)}
              />
              <GenreChipGroup
                values={filters.genres}
                onToggle={toggleGenre}
              />
              {searchEnabled && (
                <Text style={styles.resultCount}>
                  검색 결과 {totalElements}개
                </Text>
              )}
            </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 130 },
  searchBox: {
    height: 50,
    borderRadius: 5,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginTop: 70,
    marginHorizontal: 20,
    gap: 15,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  clear: {
    width: 40,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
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
  filters: { marginTop: 30, marginBottom: 8 },
  filterRow: {
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
  },
  filterLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    width: 70,
  },
  longFilterLabel: { width: 90 },
  chips: { gap: 15, paddingRight: 20 },
  chip: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    minWidth: 60,
    height: 30,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedChip: { backgroundColor: '#87888B' },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  resultCount: {
    color: colors.secondaryText,
    marginVertical: 8,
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
