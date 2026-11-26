import { getMemberMaps, type MemberMapInfo } from './memberMapService';
import {
  deleteLocalMapFile,
  hasMapFolderAccess,
  listLocalMapFiles,
  sameLocalFile,
  type DownloadedMap,
} from '../download/localMapService';

function validateResponse(response: MemberMapInfo): void {
  const validMaps = (value: unknown) =>
    Array.isArray(value) &&
    value.every(
      map =>
        map &&
        typeof map.uuid === 'string' &&
        typeof map.title === 'string' &&
        typeof map.thumbnailUrl === 'string',
    );
  const validDownloadedMaps = (value: unknown) =>
    Array.isArray(value) &&
    value.every(
      map =>
        map &&
        typeof map.code === 'string' &&
        typeof map.title === 'string' &&
        map.title.trim() &&
        (map.thumbnailUrl === null || typeof map.thumbnailUrl === 'string'),
    );
  if (
    !response ||
    !validMaps(response.likeMaps) ||
    !validMaps(response.zzimMaps) ||
    !validDownloadedMaps(response.downloadedMaps)
  ) {
    throw new Error(
      '마이페이지 응답을 확인할 수 없어 파일 정리를 중단했습니다.',
    );
  }
}

export async function synchronizeMemberMaps(
  isCurrent: () => boolean,
): Promise<(MemberMapInfo & { downloads: DownloadedMap[] }) | null> {
  // Without folder access, still load likes/favorites and skip file reconciliation.
  if (!(await hasMapFolderAccess())) {
    const response = await getMemberMaps([]);
    if (!isCurrent()) return null;
    validateResponse(response);
    return { ...response, downloads: [] };
  }
  const snapshot = await listLocalMapFiles();
  if (!isCurrent()) return null;
  const codes = [...new Set(snapshot.map(file => file.code))];
  const response = await getMemberMaps(codes);
  if (!isCurrent()) return null;
  validateResponse(response);

  // Only reconcile the files sent with this request, never new downloads.
  const currentFiles = await listLocalMapFiles();
  const serverMapByCode = new Map(
    response.downloadedMaps.map(map => [map.code, map]),
  );
  const downloads: DownloadedMap[] = [];
  for (const file of snapshot) {
    if (!isCurrent()) return null;
    if (!currentFiles.some(current => sameLocalFile(file, current))) continue;
    const serverMap = serverMapByCode.get(file.code);
    if (serverMap) {
      downloads.push({
        ...file,
        title: serverMap.title,
        ...(serverMap.thumbnailUrl
          ? { thumbnailUrl: serverMap.thumbnailUrl }
          : {}),
      });
    } else {
      await deleteLocalMapFile(file);
    }
  }
  return isCurrent() ? { ...response, downloads } : null;
}
