import { apiRequest } from '../api/apiClient';
import { downloadFile, type DownloadResult } from '../download/downloadService';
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

const activeDownloads = new Map<string, Promise<DownloadResult | null>>();

/** 진행 중인 맵 다운로드. 없으면 undefined. */
export function activeMapDownload(uuid: string) {
  return activeDownloads.get(uuid);
}

async function requestMapDownload(uuid: string) {
  const data = await apiRequest<MapDownloadResponse>(
    `/api/escape-map/${encodeURIComponent(uuid)}/download`,
    { method: 'POST' },
    { authenticated: true },
  );

  return downloadFile(data.downloadUrl, data.fileName);
}

/** 같은 맵을 받는 중이면 새로 요청하지 않아 다운로드 횟수를 중복으로 쓰지 않는다. */
export function downloadEscapeMap(
  uuid: string,
): Promise<DownloadResult | null> {
  const active = activeDownloads.get(uuid);
  if (active) return active;

  const download = requestMapDownload(uuid).finally(() =>
    activeDownloads.delete(uuid),
  );
  activeDownloads.set(uuid, download);
  return download;
}
