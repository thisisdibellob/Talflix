import { useCallback, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';
import {
  difficultyOptions,
  genreOptions,
  optionLabel,
  originOptions,
  playtimeOptions,
  qualityOptions,
} from '../../constants/catalog';
import type { SearchCategoryFilters } from '../../services/search/searchService';
import type { Genre } from '../../types/content';
import type { SingleFilterKey } from './components/SearchFilterSheet';

export type AppliedFilter = {
  key: string;
  label: string;
  onRemove: () => void;
};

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

/**
 * 검색어와 카테고리 필터 상태. 둘은 함께 쓰이지 않으므로
 * 검색어를 입력하면 필터가 비워지고, 필터를 바꾸면 검색어가 비워진다.
 */
export function useSearchFilters() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchCategoryFilters>(emptyFilters);

  const hasFilter = Boolean(
    filters.quality ||
      filters.difficulty ||
      filters.playtime ||
      filters.origin ||
      filters.genres.length > 0,
  );

  const changeQuery = useCallback((text: string) => {
    setQuery(text);
    setFilters(emptyFilters());
  }, []);

  const clearQuery = useCallback(() => setQuery(''), []);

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

  /** 필터 시트에서 고른 값을 한 번에 적용한다. 바뀐 게 없으면 아무 것도 하지 않는다. */
  const applyFilters = useCallback(
    (next: SearchCategoryFilters) => {
      if (sameFilters(filters, next)) {
        return;
      }
      Keyboard.dismiss();
      setQuery('');
      setFilters(next);
    },
    [filters],
  );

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

  return {
    query,
    filters,
    hasFilter,
    appliedFilters,
    changeQuery,
    clearQuery,
    resetFilters,
    applyFilters,
  };
}
