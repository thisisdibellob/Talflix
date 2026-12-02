import { apiRequest } from '../api/apiClient';
import type { SimpleMapInfo } from '../../types/content';

export type HomeCategory = {
  category: string;
  maps: SimpleMapInfo[];
};

export type HomeResponse = {
  categoryInfos: HomeCategory[];
  modifiedAt: string;
};

export function getHome(): Promise<HomeResponse> {
  return apiRequest<HomeResponse>('/api/home');
}

/** 로그인한 회원의 추천작. */
export function getRecommendedMaps(): Promise<HomeCategory> {
  return apiRequest<HomeCategory>(
    '/api/home/recommend',
    {},
    { authenticated: true },
  );
}
