import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFloatingTabBarLayout } from '../../app/navigation/floatingTabBar';
import { useMainTabNavigation } from '../../app/navigation/types';
import { CreatorCard } from '../../components/CreatorCard';
import { LegacyIcon } from '../../components/LegacyIcon';
import { SimpleMapCard } from '../../components/SimpleMapCard';
import { colors } from '../../constants/theme';
import { useGridLayout } from '../../hooks/useGridLayout';
import { SearchFilters } from './components/SearchFilters';
import {
  isCreatorResult,
  searchResultKey,
  useMapSearch,
  type SearchResultItem,
  type SearchTab,
} from './useMapSearch';

const tabs: { value: SearchTab; label: string }[] = [
  { value: 'content', label: '제목' },
  { value: 'creator', label: '제작자' },
];

export function SearchScreen() {
  const navigation = useMainTabNavigation();
  const { contentPaddingBottom } = useFloatingTabBarLayout();
  const { columns, cardWidth } = useGridLayout();
  const search = useMapSearch();
  const listRef = useRef<FlatList<SearchResultItem[]>>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const rows = useMemo(() => {
    const chunks: SearchResultItem[][] = [];
    for (let i = 0; i < search.results.length; i += columns) {
      chunks.push(search.results.slice(i, i + columns));
    }
    return chunks;
  }, [search.results, columns]);

  const itemKey = (item: SearchResultItem, index: number) =>
    `${searchResultKey(item, index)}-${index}`;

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
          row.map((item, i) => itemKey(item, index * columns + i)).join('|')
        }
        onEndReached={search.loadNextPage}
        onEndReachedThreshold={0.4}
        onScroll={({ nativeEvent }) =>
          setShowScrollTop(nativeEvent.contentOffset.y > 500)
        }
        scrollEventThrottle={100}
        renderItem={({ item: row, index: rowIndex }) => (
          <View style={styles.gridRow}>
            {row.map((item, i) =>
              isCreatorResult(item) ? (
                <CreatorCard
                  key={itemKey(item, rowIndex * columns + i)}
                  creator={item}
                  width={cardWidth}
                  onPress={creator =>
                    navigation.navigate('MapList', {
                      kind: 'creator',
                      creator: creator.creator,
                    })
                  }
                />
              ) : (
                <SimpleMapCard
                  key={itemKey(item, rowIndex * columns + i)}
                  map={item}
                  width={cardWidth}
                  onPress={map =>
                    navigation.navigate('Detail', { uuid: map.uuid })
                  }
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
                value={search.query}
                onChangeText={search.changeQuery}
                placeholder="제목 또는 제작자로 검색하기"
                placeholderTextColor={colors.muted}
                style={styles.input}
                returnKeyType="search"
              />
              {search.query.length > 0 && (
                <Pressable onPress={search.clearQuery} style={styles.clear}>
                  <LegacyIcon
                    name="close"
                    size={25}
                    color={colors.background}
                  />
                </Pressable>
              )}
            </View>
            <View style={styles.filters}>
              <SearchFilters
                filters={search.filters}
                onChangeFilter={(key, value) => {
                  Keyboard.dismiss();
                  search.setFilter(key, value);
                }}
                onToggleGenre={genre => {
                  Keyboard.dismiss();
                  search.toggleGenre(genre);
                }}
              />
              {search.searchEnabled && (
                <Text style={styles.resultCount}>
                  검색 결과 {search.totalElements}개
                </Text>
              )}
            </View>
            {!search.hasFilter && (
              <View style={styles.tabs}>
                {tabs.map(tab => (
                  <Pressable
                    key={tab.value}
                    onPress={() => search.setTab(tab.value)}
                    style={[
                      styles.tab,
                      search.tab === tab.value && styles.activeTab,
                    ]}
                  >
                    <Text style={styles.tabText}>{tab.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          search.searchEnabled && !search.loading ? (
            <Text style={styles.empty}>
              {search.errorMessage ?? '검색 결과가 없습니다.'}
            </Text>
          ) : null
        }
        ListFooterComponent={
          search.loading || search.loadingMore ? (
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
