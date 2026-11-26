import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { colors } from '../../constants/theme';
import {
  difficultyOptions,
  genreOptions,
  optionLabel,
  originOptions,
  playtimeOptions,
  qualityOptions,
} from '../../constants/catalog';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { useGridLayout } from '../../hooks/useGridLayout';
import { useNearEndLoader } from '../../hooks/useNearEndLoader';
import { usePagedList, type FetchPage } from '../../hooks/usePagedList';
import {
  searchByCategory,
  searchByCreator,
  searchByName,
  type SearchCategoryFilters,
} from '../../services/search/searchService';
import type {
  Genre,
  SimpleCreatorInfo,
  SimpleMapInfo,
} from '../../types/content';
import {
  SearchFilterSheet,
  type SingleFilterKey,
} from './components/SearchFilterSheet';
import {
  CreatorAvatar,
  SectionTitle,
  TopResultCard,
  creatorKey,
} from './components/SearchResultSections';

const END_REACHED_THRESHOLD = 0.4;
const TEXT_SEARCH_DEBOUNCE_MS = 300;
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

export function SearchScreen() {
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const navigation = useMainTabNavigation();
  const listRef = useRef<FlatList<SimpleMapInfo[]>>(null);
  const { columns, cardWidth } = useGridLayout();

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchCategoryFilters>(emptyFilters);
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

  const textSearch = !hasFilter && searchEnabled;

  // A filter search runs right away; a text query waits for typing to pause.
  const fetchMaps = useMemo<FetchPage<SimpleMapInfo> | null>(() => {
    if (!searchEnabled) {
      return null;
    }
    return hasFilter
      ? (page, signal) => searchByCategory(filters, page, signal)
      : (page, signal) => searchByName(query, page, signal);
  }, [filters, hasFilter, query, searchEnabled]);
  const maps = usePagedList({
    fetchPage: fetchMaps,
    keyOf: mapMergeKey,
    debounceMs: hasFilter ? 0 : TEXT_SEARCH_DEBOUNCE_MS,
    fallbackError: {
      first: '검색 결과를 불러오지 못했습니다.',
      more: '다음 검색 결과를 불러오지 못했습니다.',
    },
  });
  const results = maps.items;
  const errorMessage = maps.error ?? maps.loadMoreError;

  // Creator matches, shown as their own section next to the map results.
  // Only fetched for a text query; category filters don't apply to creators.
  // Only the first page is used as a preview; a failure just hides the section.
  const fetchCreators = useMemo<FetchPage<SimpleCreatorInfo> | null>(
    () =>
      textSearch
        ? (page, signal) => searchByCreator(query, page, signal)
        : null,
    [query, textSearch],
  );
  const creatorPreview = usePagedList({
    fetchPage: fetchCreators,
    keyOf: creatorKey,
    debounceMs: TEXT_SEARCH_DEBOUNCE_MS,
  });
  const creators = useMemo(
    () => creatorPreview.items.slice(0, CREATOR_PREVIEW_COUNT),
    [creatorPreview.items],
  );

  const nearEnd = useNearEndLoader(maps.loadNext, END_REACHED_THRESHOLD);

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
    const gridCandidates = topResult ? results.slice(1) : results;
    if (!maps.hasNext || errorMessage) {
      return gridCandidates;
    }
    return gridCandidates.slice(
      0,
      Math.floor(gridCandidates.length / columns) * columns,
    );
  }, [columns, errorMessage, maps.hasNext, results, topResult]);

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

  const searchSettled =
    searchEnabled && !maps.loading && !creatorPreview.loading;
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
        onEndReached={maps.loadNext}
        onEndReachedThreshold={END_REACHED_THRESHOLD}
        onScroll={event => {
          nearEnd.onScroll(event);
          setShowScrollTop(event.nativeEvent.contentOffset.y > 500);
        }}
        onLayout={nearEnd.onLayout}
        onContentSizeChange={nearEnd.onContentSizeChange}
        onMomentumScrollEnd={nearEnd.onMomentumScrollEnd}
        onScrollEndDrag={nearEnd.onScrollEndDrag}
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
                  count={creatorPreview.total}
                  actionLabel={
                    creatorPreview.total >= CREATOR_SEE_ALL_MIN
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
                  keyExtractor={creatorKey}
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
              <SectionTitle title="맵" count={maps.total} />
            )}
          </>
        }
        ListFooterComponent={
          maps.loading || maps.loadingMore ? (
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
