import React, { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { useGridLayout } from '../../hooks/useGridLayout';
import { useNearEndLoader } from '../../hooks/useNearEndLoader';
import { usePagedList } from '../../hooks/usePagedList';
import { searchByCreator } from '../../services/search/searchService';
import type { RootStackScreenProps } from '../../app/navigation/types';
import type { SimpleCreatorInfo } from '../../types/content';
import { CreatorAvatar, creatorKey } from './components/SearchResultSections';

type Props = RootStackScreenProps<'CreatorSearchResults'>;

const SIDE_PADDING = 20;
const END_REACHED_THRESHOLD = 0.5;

/** Every creator matching a search query, opened from "전체 보기". */
export function CreatorSearchResultsScreen({ navigation, route }: Props) {
  const { query } = route.params;
  const insets = useSafeAreaInsets();
  const { columns, cardWidth: cellWidth } = useGridLayout({
    columns: 4,
    wideColumns: 6,
    horizontalPadding: SIDE_PADDING * 2,
    gap: 0,
  });

  const fetchPage = useCallback(
    (page: number, signal?: AbortSignal) =>
      searchByCreator(query, page, signal),
    [query],
  );
  const {
    items: creators,
    total,
    loading,
    error: errorMessage,
    loadNext,
  } = usePagedList({
    fetchPage,
    keyOf: creatorKey,
    fallbackError: {
      first: '제작자 목록을 불러오지 못했습니다.',
      more: '제작자 목록을 더 불러오지 못했습니다.',
    },
  });
  const nearEnd = useNearEndLoader(loadNext, END_REACHED_THRESHOLD);

  const openCreator = useCallback(
    (creator: SimpleCreatorInfo) =>
      navigation.navigate('MapList', {
        kind: 'creator',
        creator: creator.creator,
      }),
    [navigation],
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="제작자" onBack={navigation.goBack} insetAboveBar />
      {/* Measured here, not via FlatList onLayout: VirtualizedList also
          fires that for its header cell, which reports the wrong height. */}
      <View style={styles.listWrap} onLayout={nearEnd.onLayout}>
        <FlatList
          key={columns}
          data={creators}
          numColumns={columns}
          keyExtractor={creatorKey}
          renderItem={({ item }) => (
            <View style={[styles.cell, { width: cellWidth }]}>
              <CreatorAvatar creator={item} onPress={openCreator} />
            </View>
          )}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
          onEndReached={loadNext}
          onEndReachedThreshold={END_REACHED_THRESHOLD}
          onScroll={nearEnd.onScroll}
          onContentSizeChange={nearEnd.onContentSizeChange}
          onMomentumScrollEnd={nearEnd.onMomentumScrollEnd}
          onScrollEndDrag={nearEnd.onScrollEndDrag}
          scrollEventThrottle={100}
          ListHeaderComponent={
            !loading && !errorMessage ? (
              <Text style={styles.summary}>
                <Text style={styles.summaryQuery}>‘{query}’</Text> 제작자{' '}
                {total.toLocaleString()}명
              </Text>
            ) : null
          }
          ListEmptyComponent={
            loading ? (
              <Text style={styles.message}>불러오는 중...</Text>
            ) : (
              <Text style={styles.message}>
                {errorMessage ?? '제작자가 없습니다.'}
              </Text>
            )
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  listWrap: { flex: 1 },
  content: { paddingHorizontal: SIDE_PADDING },
  summary: {
    color: colors.secondaryText,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  summaryQuery: { color: colors.text, fontWeight: '700' },
  cell: { alignItems: 'center', marginBottom: 20 },
  message: { color: colors.muted, textAlign: 'center', marginTop: 50 },
});
