import { apiRequest } from '../api/apiClient';
import { downloadFile, type DownloadResult } from '../download/downloadService';
import type {
  EscapeMapDetail,
  MapCategoryFilter,
  SimpleMapInfo,
} from '../../types/content';

type MapDownloadResponse = {
  fileName: string;
  downloadUrl: string;
  expiresAt: string;
  dailyLimit: number;
  remainingDownloads: number;
  resetAt: string;
};

export type DownloadedMapInfo = {
  code: string;
  title: string;
  // Null when the server could not create the thumbnail.
  thumbnailUrl: string | null;
};

export type MemberMapInfo = {
  likeMaps: SimpleMapInfo[];
  zzimMaps: SimpleMapInfo[];
  downloadedMaps: DownloadedMapInfo[];
  // Absent on servers that predate the storage limit display.
  maxStorageCount?: number;
};

export type MapReactionResponse = {
  active: boolean;
  count: number;
};

export async function getEscapeMapDetail(
  uuid: string,
): Promise<EscapeMapDetail> {
  const data = await apiRequest<EscapeMapDetail>(
    `/api/escape-map/${encodeURIComponent(uuid)}`,
    {},
    { authenticated: true },
  );

  return {
    ...data,
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
  };
}

export function getCreatorMaps(creator: string): Promise<SimpleMapInfo[]> {
  return apiRequest<SimpleMapInfo[]>(
    `/api/escape-map/creator/${encodeURIComponent(creator)}`,
    {},
    { authenticated: true },
  );
}

export function getCategoryMaps(
  category: MapCategoryFilter,
): Promise<SimpleMapInfo[]> {
  return apiRequest<SimpleMapInfo[]>(
    `/api/escape-map/${category.type}/${encodeURIComponent(category.value)}`,
    {},
    { authenticated: true },
  );
}

export function getMemberMaps(codes: string[]): Promise<MemberMapInfo> {
  return apiRequest<MemberMapInfo>(
    '/api/escape-map/my',
    { method: 'POST', body: JSON.stringify({ codes }) },
    { authenticated: true },
  );
}

export function setLike(
  mapUuid: string,
  active: boolean,
): Promise<MapReactionResponse> {
  return apiRequest<MapReactionResponse>(
    `/api/escape-map/${encodeURIComponent(mapUuid)}/like`,
    { method: active ? 'PUT' : 'DELETE' },
    { authenticated: true },
  );
}

export function setZzim(
  mapUuid: string,
  active: boolean,
): Promise<MapReactionResponse> {
  return apiRequest<MapReactionResponse>(
    `/api/escape-map/${encodeURIComponent(mapUuid)}/zzim`,
    { method: active ? 'PUT' : 'DELETE' },
    { authenticated: true },
  );
}

export async function downloadEscapeMap(uuid: string): Promise<DownloadResult> {
  const data = await apiRequest<MapDownloadResponse>(
    `/api/escape-map/${encodeURIComponent(uuid)}/download`,
    { method: 'POST' },
    { authenticated: true },
  );

  return downloadFile(data.downloadUrl, data.fileName);
}
