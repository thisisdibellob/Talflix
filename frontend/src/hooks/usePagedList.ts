import { useCallback, useEffect, useRef, useState } from 'react';
import type { PageResponse } from '../services/api/pageResponse';
import { mergePage } from '../utils/mergePage';

export type FetchPage<T> = (
  page: number,
  signal?: AbortSignal,
) => Promise<PageResponse<T>>;

type Options<T> = {
  /**
   * 페이지 요청 함수. 함수가 바뀌면 이전 결과를 버리고 0페이지부터 다시 불러오고,
   * null이면 요청하지 않고 목록을 비운다.
   */
  fetchPage: FetchPage<T> | null;
  /** 페이지를 이어 붙일 때 중복을 걸러내는 key. */
  keyOf: (item: T, index: number) => string;
  /** 첫 페이지 요청 전 대기 시간(입력 디바운스). */
  debounceMs?: number;
  /** 서버가 메시지를 주지 않았을 때 보여줄 문구. */
  fallbackError?: { first: string; more: string };
};

type PagedState<T> = {
  items: T[];
  page: number;
  total: number;
  hasNext: boolean;
  loading: boolean;
  loadingMore: boolean;
  /** 첫 페이지 요청 실패 메시지. */
  error: string | null;
  /** 다음 페이지 요청 실패 메시지. 이미 불러온 항목은 유지된다. */
  loadMoreError: string | null;
};

const DEFAULT_FALLBACK_ERROR = {
  first: '목록을 불러오지 못했습니다.',
  more: '다음 목록을 불러오지 못했습니다.',
};

function emptyState<T>(loading: boolean): PagedState<T> {
  return {
    items: [],
    page: 0,
    total: 0,
    hasNext: false,
    loading,
    loadingMore: false,
    error: null,
    loadMoreError: null,
  };
}

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/**
 * 페이지 단위로 이어 불러오는 목록의 상태를 관리한다.
 * 요청 조건이 바뀐 뒤 늦게 도착한 이전 응답은 무시한다.
 */
export function usePagedList<T>({
  fetchPage,
  keyOf,
  debounceMs = 0,
  fallbackError = DEFAULT_FALLBACK_ERROR,
}: Options<T>) {
  const [state, setState] = useState<PagedState<T>>(() =>
    emptyState(fetchPage !== null),
  );
  // 요청 조건이 바뀔 때마다 증가해, 이전 조건의 응답을 구분한다.
  const generation = useRef(0);
  const loadingMoreRef = useRef(false);
  const latest = useRef({ keyOf, fallbackError });

  useEffect(() => {
    latest.current = { keyOf, fallbackError };
  });

  useEffect(() => {
    const current = ++generation.current;
    loadingMoreRef.current = false;

    if (!fetchPage) {
      setState(emptyState(false));
      return;
    }

    setState(emptyState(true));
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchPage(0, controller.signal)
        .then(response => {
          if (generation.current !== current) {
            return;
          }
          setState(previous => ({
            ...previous,
            items: response.content,
            page: response.number,
            total: response.totalElements,
            hasNext: !response.last,
            loading: false,
          }));
        })
        .catch(error => {
          if (generation.current !== current) {
            return;
          }
          setState(previous => ({
            ...previous,
            error: messageOf(error, latest.current.fallbackError.first),
            loading: false,
          }));
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
      if (generation.current === current) {
        generation.current += 1;
      }
    };
  }, [debounceMs, fetchPage]);

  const { loading, hasNext, page } = state;

  const loadNext = useCallback(() => {
    if (!fetchPage || loading || !hasNext || loadingMoreRef.current) {
      return;
    }

    const current = generation.current;
    loadingMoreRef.current = true;
    setState(previous => ({ ...previous, loadingMore: true }));

    fetchPage(page + 1)
      .then(response => {
        if (generation.current !== current) {
          return;
        }
        setState(previous => ({
          ...previous,
          items: mergePage(
            previous.items,
            response.content,
            latest.current.keyOf,
          ),
          page: response.number,
          total: response.totalElements,
          hasNext: !response.last,
          loadMoreError: null,
        }));
      })
      .catch(error => {
        if (generation.current !== current) {
          return;
        }
        setState(previous => ({
          ...previous,
          loadMoreError: messageOf(error, latest.current.fallbackError.more),
        }));
      })
      .finally(() => {
        if (generation.current === current) {
          loadingMoreRef.current = false;
          setState(previous => ({ ...previous, loadingMore: false }));
        }
      });
  }, [fetchPage, hasNext, loading, page]);

  return { ...state, loadNext };
}
