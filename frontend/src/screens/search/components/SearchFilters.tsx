import React from 'react';
import {
  difficultyOptions,
  genreOptions,
  originOptions,
  playtimeOptions,
  qualityOptions,
  type CatalogOption,
} from '../../../constants/catalog';
import type { SearchCategoryFilters } from '../../../services/search/searchService';
import type { Genre } from '../../../types/content';
import type { SingleFilterKey } from '../useMapSearch';
import { FilterChipRow } from './FilterChipRow';

type Props = {
  filters: SearchCategoryFilters;
  onChangeFilter: <K extends SingleFilterKey>(
    key: K,
    value: SearchCategoryFilters[K],
  ) => void;
  onToggleGenre: (genre: Genre) => void;
};

/** 하나만 고를 수 있는 필터 줄. 선택된 칩을 다시 누르면 해제된다. */
function SingleSelectRow<K extends SingleFilterKey>({
  label,
  filterKey,
  options,
  filters,
  onChangeFilter,
  wideLabel,
}: {
  label: string;
  filterKey: K;
  options: CatalogOption<NonNullable<SearchCategoryFilters[K]>>[];
  wideLabel?: boolean;
} & Pick<Props, 'filters' | 'onChangeFilter'>) {
  const selected = filters[filterKey];
  return (
    <FilterChipRow
      label={label}
      options={options}
      wideLabel={wideLabel}
      isSelected={value => value === selected}
      onPress={value =>
        onChangeFilter(filterKey, value === selected ? undefined : value)
      }
    />
  );
}

/** 퀄리티/난이도/플레이타임/원산지/장르 필터 묶음. */
export function SearchFilters({
  filters,
  onChangeFilter,
  onToggleGenre,
}: Props) {
  const shared = { filters, onChangeFilter };
  return (
    <>
      <SingleSelectRow
        label="퀄리티"
        filterKey="quality"
        options={qualityOptions}
        {...shared}
      />
      <SingleSelectRow
        label="난이도"
        filterKey="difficulty"
        options={difficultyOptions}
        {...shared}
      />
      <SingleSelectRow
        label="플레이타임"
        filterKey="playtime"
        options={playtimeOptions}
        wideLabel
        {...shared}
      />
      <SingleSelectRow
        label="원산지"
        filterKey="origin"
        options={originOptions}
        {...shared}
      />
      <FilterChipRow
        label="장르"
        options={genreOptions}
        isSelected={genre => filters.genres.includes(genre)}
        onPress={onToggleGenre}
      />
    </>
  );
}
