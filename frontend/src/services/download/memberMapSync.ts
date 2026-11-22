import { getMemberMaps, type MemberMapInfo } from '../content/contentService';
import {
  deleteLocalMapFile,
  hasMapFolderAccess,
  listLocalMapFiles,
  sameLocalFile,
  type DownloadedMap,
} from './localMapService';

function validateResponse(response: MemberMapInfo): void {
  const validMaps = (value: unknown) => Array.isArray(value) && value.every(map =>
    map && typeof map.uuid === 'string' && typeof map.title === 'string' &&
    typeof map.thumbnailUrl === 'string',
  );
  if (!response || !validMaps(response.likeMaps) || !validMaps(response.zzimMaps) ||
      !response.codeName || typeof response.codeName !== 'object' ||
      Array.isArray(response.codeName) ||
      Object.values(response.codeName).some(title => typeof title !== 'string' || !title.trim())) {
    throw new Error('마이페이지 응답을 확인할 수 없어 파일 정리를 중단했습니다.');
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
  const downloads: DownloadedMap[] = [];
  for (const file of snapshot) {
    if (!isCurrent()) return null;
    if (!currentFiles.some(current => sameLocalFile(file, current))) continue;
    if (Object.prototype.hasOwnProperty.call(response.codeName, file.code)) {
      const thumbnail = response.codeThumbnail?.[file.code];
      downloads.push({
        ...file,
        title: response.codeName[file.code],
        ...(typeof thumbnail === 'string' && thumbnail ? { thumbnailUrl: thumbnail } : {}),
      });
    } else {
      await deleteLocalMapFile(file);
    }
  }
  return isCurrent() ? { ...response, downloads } : null;
}
