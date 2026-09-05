import { apiRequest } from '../api/apiClient';
import type { SimpleMapInfo } from '../content/contentService';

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
