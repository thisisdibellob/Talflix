import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import {
  searchByCreator,
  type SimpleCreatorInfo,
} from '../../services/search/searchService';
import type { RootStackParamList } from '../../types/content';
import { CreatorAvatar } from './SearchResultSections';

type Props = NativeStackScreenProps<RootStackParamList, 'CreatorSearchResults'>;

const SIDE_PADDING = 20;

function creatorKey(creator: SimpleCreatorInfo, index: number) {
  return creator.creator || creator.thumbnailUrl || `index:${index}`;
}

/** Every creator matching a search query, opened from "전체 보기". */
export function CreatorSearchResultsScreen({ navigation, route }: Props) {
  const { query } = route.params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const columns = width >= 700 ? 6 : 4;
  const cellWidth = (width - SIDE_PADDING * 2) / columns;

  const [creators, setCreators] = useState<SimpleCreatorInfo[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const loadingMoreRef = useRef(false);
  const listHeight = useRef(0);
  const contentHeight = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    searchByCreator(query, 0, controller.signal)
      .then(response => {
        setCreators(response.content);
        setPage(response.number);
        setTotal(response.totalElements);
        setHasNext(!response.last);
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : '제작자 목록을 불러오지 못했습니다.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [query]);

  const loadMore = useCallback(() => {
    if (loading || !hasNext || loadingMoreRef.current) {
      return;
    }
    loadingMoreRef.current = true;
    searchByCreator(query, page + 1)
      .then(response => {
        setCreators(previous => {
          const byKey = new Map(
            previous.map((creator, index) => [
              creatorKey(creator, index),
              creator,
            ]),
          );
          response.content.forEach((creator, index) =>
            byKey.set(creatorKey(creator, previous.length + index), creator),
          );
          return [...byKey.values()];
        });
        setPage(response.number);
        setTotal(response.totalElements);
        setHasNext(!response.last);
      })
      .catch(() => {})
      .finally(() => {
        loadingMoreRef.current = false;
      });
  }, [hasNext, loading, page, query]);

  // onEndReached only fires on scroll, so a page that doesn't fill the screen
  // would never load the rest. Re-check whenever loading settles or the
  // content/list size changes, and keep fetching until the screen is full.
  const loadMoreIfShort = useCallback(() => {
    if (
      listHeight.current > 0 &&
      contentHeight.current > 0 &&
      contentHeight.current <= listHeight.current
    ) {
      loadMore();
    }
  }, [loadMore]);

  useEffect(() => {
    loadMoreIfShort();
  }, [loadMoreIfShort]);

  const openCreator = useCallback(
    (creator: SimpleCreatorInfo) =>
      navigation.navigate('MyList', { creator: creator.creator }),
    [navigation],
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="제작자" onBack={navigation.goBack} insetAboveBar />
      {/* Measured here, not via FlatList onLayout: VirtualizedList also
          fires that for its header cell, which reports the wrong height. */}
      <View
        style={styles.listWrap}
        onLayout={({ nativeEvent }) => {
          listHeight.current = nativeEvent.layout.height;
          loadMoreIfShort();
        }}
      >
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
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          onContentSizeChange={(_, height) => {
            contentHeight.current = height;
            loadMoreIfShort();
          }}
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
