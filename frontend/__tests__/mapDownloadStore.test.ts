import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { ApiError } from '../src/services/api/apiClient';
import { requestMapDownload } from '../src/services/content/contentService';
import {
  downloadFile,
  getAndroidDownloadState,
  resumeAndroidDownload,
} from '../src/services/download/downloadService';
import { hasMapFolderAccess } from '../src/services/download/localMapService';
import { MapDownloadStore } from '../src/services/download/mapDownloadStore';

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock('../src/services/api/apiClient', () => ({
  ApiError: class extends Error {
    status: number;
    constructor(message: string, code: number) {
      super(message);
      this.status = code;
    }
  },
}));
jest.mock('../src/services/content/contentService', () => ({
  requestMapDownload: jest.fn(),
}));
jest.mock('../src/services/download/downloadService', () => ({
  downloadFile: jest.fn(),
  getAndroidDownloadState: jest.fn(),
  resumeAndroidDownload: jest.fn(),
}));
jest.mock('../src/services/download/localMapService', () => ({
  hasMapFolderAccess: jest.fn(),
}));

const storage = jest.mocked(AsyncStorage);
const request = jest.mocked(requestMapDownload);
const file = jest.mocked(downloadFile);
const state = jest.mocked(getAndroidDownloadState);
const resume = jest.mocked(resumeAndroidDownload);
const saved = { savedTo: 'android-downloads' } as const;

const settle = () => jest.advanceTimersByTimeAsync(0);
const pending = () => new Promise<never>(() => undefined);
const lastSaved = () => JSON.parse(storage.setItem.mock.calls.at(-1)![1]);
const restoreWith = (completed = false) =>
  storage.getItem.mockResolvedValue(
    JSON.stringify({ a: { downloadId: 7, title: '맵 A', completed } }),
  );

describe('MapDownloadStore', () => {
  let store: MapDownloadStore;
  const onEvent = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    jest.useFakeTimers();
    Platform.OS = 'android';
    storage.getItem.mockResolvedValue(null);
    storage.setItem.mockResolvedValue(undefined);
    jest.mocked(hasMapFolderAccess).mockResolvedValue(true);
    request.mockResolvedValue({
      downloadUrl: 'https://example.com/a',
      fileName: 'a.mcworld',
    } as Awaited<ReturnType<typeof requestMapDownload>>);
    store = new MapDownloadStore();
    store.onEvent(onEvent);
  });

  afterEach(() => jest.useRealTimers());

  it('진행률을 공유하고 같은 맵을 중복으로 요청하지 않는다', async () => {
    file.mockImplementation((_url, _name, options) => {
      options!.onEnqueued!(7);
      options!.onProgress!({ status: 'running', received: 5, total: 20 });
      return pending();
    });
    store.start('a', '맵 A');
    expect(store.get('a')?.status).toBe('preparing');
    store.start('a', '맵 A');
    await settle();
    store.start('a', '맵 A');
    await settle();

    expect(request).toHaveBeenCalledTimes(1);
    expect(store.get('a')).toMatchObject({
      status: 'running',
      received: 5,
      total: 20,
    });
    expect(lastSaved()).toEqual({
      a: { downloadId: 7, title: '맵 A', completed: false },
    });
  });

  it('완료를 알리고 완료 표시를 잠깐만 유지한다', async () => {
    file.mockImplementation(async (_url, _name, options) => {
      options!.onEnqueued!(7);
      return saved;
    });
    store.start('a', '맵 A');
    await settle();

    expect(onEvent).toHaveBeenCalledWith({
      type: 'completed',
      uuid: 'a',
      title: '맵 A',
    });
    expect(store.get('a')?.status).toBe('done');
    expect(store.wasCompleted('a')).toBe(true);
    await jest.advanceTimersByTimeAsync(3000);
    expect(store.get('a')).toBeUndefined();
  });

  it('완료 뒤 늦게 온 진행률을 무시한다', async () => {
    let late = () => {};
    file.mockImplementation(async (_url, _name, options) => {
      late = () =>
        options!.onProgress!({ status: 'running', received: 1, total: 2 });
      return saved;
    });
    store.start('a', '맵 A');
    await settle();
    late();
    expect(store.get('a')?.status).toBe('done');
  });

  it('네트워크 실패는 다시 시도할 수 있게 남긴다', async () => {
    request.mockRejectedValueOnce(new ApiError('연결 실패', 0));
    store.start('a', '맵 A');
    await settle();
    expect(store.get('a')?.status).toBe('failed');
    expect(onEvent.mock.calls[0][0].type).toBe('failed');

    file.mockResolvedValue(saved);
    store.start('a', '맵 A');
    await settle();
    expect(store.get('a')?.status).toBe('done');
  });

  it('서버가 거절하면 실패 상태를 남기지 않고 이유를 알린다', async () => {
    request.mockRejectedValue(new ApiError('횟수 소진', 429));
    store.start('a', '맵 A');
    await settle();
    expect(store.get('a')).toBeUndefined();
    expect(onEvent.mock.calls[0][0]).toMatchObject({
      type: 'rejected',
      title: '맵 A',
      error: { status: 429 },
    });
  });

  it('사용자가 취소하면 알리지 않고 기록을 지운다', async () => {
    file.mockImplementation(async (_url, _name, options) => {
      options!.onEnqueued!(7);
      return null;
    });
    store.start('a', '맵 A');
    await settle();
    expect(store.get('a')).toBeUndefined();
    expect(onEvent).not.toHaveBeenCalled();
    expect(lastSaved()).toEqual({});
  });

  it('앱을 다시 켜면 받고 있던 다운로드를 이어서 확인한다', async () => {
    restoreWith();
    state.mockResolvedValue({ status: 'running', received: 12, total: 20 });
    let finish = (_result: typeof saved) => {};
    resume.mockReturnValue(
      new Promise(resolve => {
        finish = resolve;
      }),
    );
    // 복구가 끝나기 전에 눌러도 새로 요청하지 않는다.
    store.start('a', '맵 A');
    await settle();
    expect(store.get('a')).toMatchObject({ status: 'running', received: 12 });
    expect(request).not.toHaveBeenCalled();

    finish(saved);
    await settle();
    expect(store.get('a')?.status).toBe('done');
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it('꺼진 동안 완료됐는데 폴더가 없으면 완료 기록을 유지한다', async () => {
    restoreWith();
    state.mockResolvedValue({ status: 'success', received: 20, total: 20 });
    jest.mocked(hasMapFolderAccess).mockResolvedValue(false);
    await store.restore();
    expect(store.wasCompleted('a')).toBe(true);
  });

  it('폴더가 연결돼 있으면 완료 기록을 정리한다', async () => {
    restoreWith(true);
    state.mockResolvedValue({ status: 'success', received: 20, total: 20 });
    await store.restore();
    await settle();
    expect(store.wasCompleted('a')).toBe(false);
    expect(lastSaved()).toEqual({});
  });
});
