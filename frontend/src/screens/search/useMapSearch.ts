import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

export type SearchTab = 'content' | 'creator';
export type SearchResultItem = SimpleMapInfo | SimpleCreatorInfo;
export type SingleFilterKey = Exclude<keyof SearchCategoryFilters, 'genres'>;

const TEXT_SEARCH_DEBOUNCE_MS = 300;

export function isCreatorResult(
  item: SearchResultItem,
): item is SimpleCreatorInfo {
  return !('uuid' in item);
}

/** 페이지를 이어 붙일 때 같은 항목이 중복되지 않도록 식별하는 키. */
export function searchResultKey(item: SearchResultItem, index: number) {
  if (isCreatorResult(item)) {
    return item.thumbnailUrl ? `thumb:${item.thumbnailUrl}` : `index:${index}`;
  }
  const title = item.title?.trim();
  return item.uuid || (title ? `title:${title}` : `index:${index}`);
}

function emptyFilters(): SearchCategoryFilters {
  return { genres: [] };
}

/**
 * 검색 화면의 상태와 요청을 담당한다.
 *
 * 검색어(제목/제작자 탭)와 카테고리 필터는 동시에 쓸 수 없어서, 한쪽을
 * 바꾸면 다른 쪽을 비운다. 조건이 바뀔 때마다 첫 페이지부터 다시 받는다.
 */
export function useMapSearch() {
  const searchGeneration = useRef(0);
  const loadingMoreRef = useRef(false);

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
    (
      page: number,
      signal?: AbortSignal,
    ): Promise<SearchPage<SearchResultItem>> => {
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
    const delay = hasFilter ? 0 : TEXT_SEARCH_DEBOUNCE_MS;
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
    if (!searchEnabled || loading || !hasNextPage || loadingMoreRef.current) {
      return;
    }

    const generation = searchGeneration.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);

    requestPage(currentPage + 1)
      .then(response => {
        if (searchGeneration.current !== generation) {
          return;
        }
        setResults(previous => {
          const byKey = new Map(
            previous.map((item, index) => [searchResultKey(item, index), item]),
          );
          response.content.forEach((item, index) =>
            byKey.set(searchResultKey(item, previous.length + index), item),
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
  }, [currentPage, hasNextPage, loading, requestPage, searchEnabled]);

  const changeQuery = useCallback((text: string) => {
    setQuery(text);
    setFilters(emptyFilters());
  }, []);

  const clearQuery = useCallback(() => setQuery(''), []);

  const selectFilters = useCallback(
    (update: (previous: SearchCategoryFilters) => SearchCategoryFilters) => {
      setTab('content');
      setQuery('');
      setFilters(update);
    },
    [],
  );

  const setFilter = useCallback(
    <K extends SingleFilterKey>(key: K, value: SearchCategoryFilters[K]) =>
      selectFilters(previous => ({ ...previous, [key]: value })),
    [selectFilters],
  );

  const toggleGenre = useCallback(
    (genre: Genre) =>
      selectFilters(previous => ({
        ...previous,
        genres: previous.genres.includes(genre)
          ? previous.genres.filter(value => value !== genre)
          : [...previous.genres, genre],
      })),
    [selectFilters],
  );

  return {
    query,
    tab,
    filters,
    hasFilter,
    searchEnabled,
    results,
    totalElements,
    loading,
    loadingMore,
    errorMessage,
    changeQuery,
    clearQuery,
    setTab,
    setFilter,
    toggleGenre,
    loadNextPage,
  };
}
