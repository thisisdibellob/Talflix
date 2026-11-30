import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { ApiError } from '../api/apiClient';
import { requestMapDownload } from '../content/contentService';
import { storageKeys } from '../storage/preferences';
import {
  downloadFile,
  getAndroidDownloadState,
  resumeAndroidDownload,
  type DownloadProgress,
  type DownloadResult,
} from './downloadService';
import { hasMapFolderAccess } from './localMapService';

export type MapDownload = {
  uuid: string;
  title: string;
  /** done은 완료 표시를 위해 잠깐만 유지된다. */
  status: 'preparing' | 'running' | 'paused' | 'done' | 'failed';
  received: number;
  total: number | null;
};

export type MapDownloadEvent =
  | { type: 'completed'; uuid: string; title: string }
  /** rejected는 서버가 거절해 다시 시도해도 소용없는 실패다. */
  | { type: 'rejected'; uuid: string; title: string; error: ApiError }
  | { type: 'failed'; uuid: string; title: string };

/** Android 시스템 다운로드 기록. 앱을 다시 켰을 때 진행 상태를 되찾는 데 쓴다. */
type AndroidRecord = { downloadId: number; title: string; completed: boolean };

/** 화면이 완료 표시를 정리하지 않았을 때 남은 표시를 치우는 시간. */
const DONE_FALLBACK_MS = 3000;

function isRejected(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

/** 맵 다운로드 진행 상태의 단일 출처. 화면을 나가거나 옮겨도 유지된다. */
export class MapDownloadStore {
  private downloads = new Map<string, MapDownload>();
  private records = new Map<string, AndroidRecord>();
  private listeners = new Set<() => void>();
  private eventListeners = new Set<(event: MapDownloadEvent) => void>();
  private restoring: Promise<void> | null = null;
  private saving: Promise<void> = Promise.resolve();
  /** 이미 결과를 기다리고 있는 다운로드. 같은 다운로드를 두 번 기다리지 않게 한다. */
  private watching = new Set<string>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  onEvent = (listener: (event: MapDownloadEvent) => void) => {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  };

  get = (uuid: string): MapDownload | undefined => this.downloads.get(uuid);

  /** Android에서 다 받았지만 저장 폴더가 연결되지 않아 앱이 파일을 볼 수 없을 수 있는 맵. */
  wasCompleted = (uuid: string): boolean =>
    this.records.get(uuid)?.completed === true;

  isActive = (uuid: string): boolean => {
    const status = this.downloads.get(uuid)?.status;
    return (
      status === 'preparing' || status === 'running' || status === 'paused'
    );
  };

  /** 같은 맵을 받는 중이면 새로 요청하지 않아 다운로드 횟수를 중복으로 쓰지 않는다. */
  start(uuid: string, title: string): void {
    if (this.isActive(uuid)) return;
    this.set({ uuid, title, status: 'preparing', received: 0, total: null });
    this.run(uuid, title).catch(() => undefined);
  }

  /** 완료 표시를 치운다. 그사이 다시 받기 시작했으면 건드리지 않는다. */
  dismissDone(uuid: string): void {
    if (this.downloads.get(uuid)?.status === 'done') this.remove(uuid);
  }

  /** 앱을 다시 켰을 때 시스템이 계속 받고 있던 다운로드를 이어서 확인한다. */
  restore = (): Promise<void> => {
    if (!this.restoring) {
      this.restoring =
        Platform.OS === 'android'
          ? this.restoreAndroid().catch(() => undefined)
          : Promise.resolve();
    }
    return this.restoring;
  };

  private async restoreAndroid(): Promise<void> {
    const saved = await AsyncStorage.getItem(storageKeys.androidDownloads);
    if (!saved) return;
    const entries = Object.entries(
      JSON.parse(saved) as Record<string, AndroidRecord>,
    );
    const folderAccess = await hasMapFolderAccess().catch(() => false);

    for (const [uuid, record] of entries) {
      // 상태를 확인하지 못하면 다음 실행에서 다시 확인하도록 기록을 남겨 둔다.
      this.records.set(uuid, record);
      const state = await getAndroidDownloadState(record.downloadId).catch(
        () => null,
      );
      if (!state) continue;
      if (state.status === 'running' || state.status === 'paused') {
        this.set({
          uuid,
          title: record.title,
          status: state.status,
          received: state.received,
          total: state.total > 0 ? state.total : null,
        });
        this.watch(uuid, record.title, () =>
          resumeAndroidDownload(record.downloadId, progress =>
            this.progress(uuid, record.title, progress),
          ),
        ).catch(() => undefined);
      } else if (state.status === 'success' && !folderAccess) {
        this.records.set(uuid, { ...record, completed: true });
      } else {
        this.records.delete(uuid);
      }
    }
    this.notify();
    this.save();
  }

  private async run(uuid: string, title: string): Promise<void> {
    await this.restore();
    // 앱을 켜기 전부터 시스템이 받고 있었다면 새로 요청하지 않는다.
    if (this.watching.has(uuid)) return;
    await this.watch(uuid, title, async () => {
      const { downloadUrl, fileName } = await requestMapDownload(uuid);
      return downloadFile(downloadUrl, fileName, {
        onProgress: progress => this.progress(uuid, title, progress),
        onEnqueued: downloadId => {
          this.records.set(uuid, { downloadId, title, completed: false });
          this.save();
        },
      });
    });
  }

  private async watch(
    uuid: string,
    title: string,
    wait: () => Promise<DownloadResult | null>,
  ): Promise<void> {
    this.watching.add(uuid);
    try {
      const result = await wait();
      this.watching.delete(uuid);
      if (!result) {
        this.forget(uuid);
        this.remove(uuid);
        return;
      }
      const record = this.records.get(uuid);
      if (record) {
        this.records.set(uuid, { ...record, completed: true });
        this.save();
      }
      this.finish(uuid, title);
    } catch (error) {
      this.watching.delete(uuid);
      this.forget(uuid);
      if (isRejected(error)) {
        this.remove(uuid);
        this.emit({ type: 'rejected', uuid, title, error });
        return;
      }
      this.set({ uuid, title, status: 'failed', received: 0, total: null });
      this.emit({ type: 'failed', uuid, title });
    }
  }

  private finish(uuid: string, title: string): void {
    const done: MapDownload = {
      uuid,
      title,
      status: 'done',
      received: 0,
      total: null,
    };
    this.set(done);
    setTimeout(() => {
      if (this.downloads.get(uuid) === done) this.remove(uuid);
    }, DONE_FALLBACK_MS);
    this.emit({ type: 'completed', uuid, title });
  }

  private progress(
    uuid: string,
    title: string,
    { status, received, total }: DownloadProgress,
  ): void {
    // 끝난 뒤 늦게 도착한 진행률이 완료·실패 상태를 덮어쓰지 않게 한다.
    if (!this.watching.has(uuid)) return;
    this.set({ uuid, title, status, received, total });
  }

  private set(download: MapDownload): void {
    this.downloads.set(download.uuid, download);
    this.notify();
  }

  private remove(uuid: string): void {
    this.downloads.delete(uuid);
    this.notify();
  }

  private forget(uuid: string): void {
    if (this.records.delete(uuid)) this.save();
  }

  private notify(): void {
    this.listeners.forEach(listener => listener());
  }

  private emit(event: MapDownloadEvent): void {
    this.eventListeners.forEach(listener => listener(event));
  }

  /** 저장 순서가 뒤바뀌지 않도록 앞선 저장이 끝난 뒤 저장한다. */
  private save(): void {
    const json = JSON.stringify(Object.fromEntries(this.records));
    this.saving = this.saving
      .then(() => AsyncStorage.setItem(storageKeys.androidDownloads, json))
      .catch(() => undefined);
  }
}

export const mapDownloads = new MapDownloadStore();
