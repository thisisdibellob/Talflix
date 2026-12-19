import { apiRequest } from '../api/apiClient';
import type { EscapeMapDetail, SimpleMapInfo } from '../../types/content';

type MapDownloadResponse = {
  fileName: string;
  downloadUrl: string;
  expiresAt: string;
  dailyLimit: number;
  remainingDownloads: number;
  resetAt: string;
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
    downloadable: data.downloadable ?? true,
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

/** 다운로드 URL을 발급받는다. 호출할 때마다 하루 다운로드 횟수를 쓴다. */
export function requestMapDownload(uuid: string): Promise<MapDownloadResponse> {
  return apiRequest<MapDownloadResponse>(
    `/api/escape-map/${encodeURIComponent(uuid)}/download`,
    { method: 'POST' },
    { authenticated: true },
  );
}
