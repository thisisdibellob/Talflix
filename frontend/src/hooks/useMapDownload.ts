import { useCallback, useSyncExternalStore } from 'react';
import { mapDownloads } from '../services/download/mapDownloadStore';

/** 맵의 다운로드 진행 상태. 같은 맵을 보는 화면이 여러 개여도 함께 바뀐다. */
export function useMapDownload(uuid: string) {
  const download = useSyncExternalStore(
    mapDownloads.subscribe,
    useCallback(() => mapDownloads.get(uuid), [uuid]),
  );
  const wasCompleted = useSyncExternalStore(
    mapDownloads.subscribe,
    useCallback(() => mapDownloads.wasCompleted(uuid), [uuid]),
  );
  return { download, wasCompleted };
}
