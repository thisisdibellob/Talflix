import { apiRequest } from '../api/apiClient';
import type { SimpleMapInfo } from '../../types/content';

export type DownloadedMapInfo = {
  uuid: string;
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

/** 좋아요·찜 목록과, 보낸 파일 uuid 중 서버가 아는 다운로드 맵 정보를 가져온다. */
export function getMemberMaps(uuids: string[]): Promise<MemberMapInfo> {
  return apiRequest<MemberMapInfo>(
    '/api/escape-map/my',
    { method: 'POST', body: JSON.stringify({ uuids }) },
    { authenticated: true },
  );
}
