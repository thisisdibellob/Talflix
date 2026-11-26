import { apiRequest } from '../api/apiClient';
import type {
  Difficulty,
  Genre,
  Playtime,
  Quality,
  SearchOrigin,
  SimpleCreatorInfo,
  SimpleMapInfo,
} from '../../types/content';

export type SearchCategoryFilters = {
  quality?: Quality;
  difficulty?: Difficulty;
  playtime?: Playtime;
  origin?: SearchOrigin;
  genres: Genre[];
};

export type SearchPage<T> = {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

const PAGE_SIZE = 20;

function queryString(entries: Array<[string, string | number | undefined]>) {
  return entries
    .filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
}

export function searchByName(
  name: string,
  page: number,
  signal?: AbortSignal,
): Promise<SearchPage<SimpleMapInfo>> {
  const query = queryString([
    ['name', name],
    ['page', page],
    ['size', PAGE_SIZE],
  ]);

  return apiRequest<SearchPage<SimpleMapInfo>>(
    `/api/search/name?${query}`,
    { signal },
    { authenticated: true },
  );
}

export function searchByCreator(
  creator: string,
  page: number,
  signal?: AbortSignal,
): Promise<SearchPage<SimpleCreatorInfo>> {
  const query = queryString([
    ['creator', creator],
    ['page', page],
    ['size', PAGE_SIZE],
  ]);

  return apiRequest<SearchPage<SimpleCreatorInfo>>(
    `/api/search/creator?${query}`,
    { signal },
    { authenticated: true },
  );
}

export function searchByCategory(
  filters: SearchCategoryFilters,
  page: number,
  signal?: AbortSignal,
): Promise<SearchPage<SimpleMapInfo>> {
  const entries: Array<[string, string | number | undefined]> = [
    ['quality', filters.quality],
    ['difficulty', filters.difficulty],
    ['playtime', filters.playtime],
    ['origin', filters.origin],
    ...filters.genres.map(genre => ['genres', genre] as [string, string]),
    ['page', page],
    ['size', PAGE_SIZE],
  ];

  return apiRequest<SearchPage<SimpleMapInfo>>(
    `/api/search/category?${queryString(entries)}`,
    { signal },
    { authenticated: true },
  );
}
