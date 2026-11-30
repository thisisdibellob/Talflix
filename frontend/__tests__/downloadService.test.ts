import { NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { downloadFile } from '../src/services/download/downloadService';

jest.mock('react-native', () => ({
  NativeModules: { TalflixDownload: { downloadFile: jest.fn(), getDownloadStatus: jest.fn() } },
  PermissionsAndroid: {},
  Platform: { OS: 'ios', Version: 35 },
  Share: { share: jest.fn() },
}));

jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    config: jest.fn(),
    fs: {
      dirs: { CacheDir: '/cache', DocumentDir: '/documents' },
      exists: jest.fn(),
      mv: jest.fn(),
      unlink: jest.fn(),
    },
  },
}));

const fetchFile = jest.fn();
const fs = jest.mocked(ReactNativeBlobUtil.fs);
const config = jest.mocked(ReactNativeBlobUtil.config);
const state = (status: string, received = 0, total = -1) => ({
  status,
  received,
  total,
});
const url = 'https://example.com/map.mcworld';
const temporaryPath = () => config.mock.calls[0][0].path!;

describe('downloadFile', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    Platform.OS = 'ios';
    fetchFile.mockResolvedValue({ info: () => ({ status: 200 }) });
    config.mockReturnValue({ ...ReactNativeBlobUtil, fetch: fetchFile });
    fs.exists.mockResolvedValue(false);
    fs.mv.mockResolvedValue(true);
    fs.unlink.mockResolvedValue(undefined);
  });

  it('saves an iOS download permanently without opening the share sheet', async () => {
    const result = await downloadFile(url, '탈출맵.mcworld');

    expect(result).toEqual({ savedTo: 'ios-files' });
    expect(fetchFile).toHaveBeenCalledWith('GET', url);
    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(),
      '/documents/탈출맵.mcworld',
    );
    expect(fs.unlink).toHaveBeenCalledTimes(1);
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
    expect(Share.share).not.toHaveBeenCalled();
  });

  it('preserves existing downloads by adding a number before the extension', async () => {
    fs.exists.mockImplementation(async path =>
      ['/documents/map.mcworld', '/documents/map (1).mcworld'].includes(path),
    );

    await downloadFile(url, 'map.mcworld');

    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(),
      '/documents/map (2).mcworld',
    );
  });

  it('does not publish an HTTP error response as a downloaded map', async () => {
    fetchFile.mockResolvedValue({ info: () => ({ status: 403 }) });

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow();

    expect(fs.mv).not.toHaveBeenCalled();
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
  });

  it('reports iOS progress with an unknown total as null', async () => {
    const progress = jest.fn();
    fetchFile.mockReturnValue(
      Object.assign(Promise.resolve({ info: () => ({ status: 200 }) }), {
        progress,
      }),
    );
    const onProgress = jest.fn();

    await downloadFile(url, 'map.mcworld', { onProgress });
    const report = progress.mock.calls[0][1];
    report(5, 20);
    report(0, -1);

    expect(onProgress.mock.calls).toEqual([
      [{ status: 'running', received: 5, total: 20 }],
      [{ status: 'running', received: 0, total: null }],
    ]);
  });

  it('cleans up partial downloads after a network failure', async () => {
    fetchFile.mockRejectedValue(new Error('Network failure'));

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow(
      'Network failure',
    );

    expect(fs.mv).not.toHaveBeenCalled();
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
  });

  it('reports save failures without claiming the download completed', async () => {
    fs.mv.mockRejectedValue(new Error('Disk full'));

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow('Disk full');

    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
  });

  it('keeps the saved file name inside the documents directory', async () => {
    await downloadFile(url, '../../map.mcworld');

    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(),
      '/documents/map.mcworld',
    );
  });

  it('continues to use the native download manager on Android', async () => {
    Platform.OS = 'android';
    NativeModules.TalflixDownload.downloadFile.mockResolvedValue(7);
    NativeModules.TalflixDownload.getDownloadStatus.mockResolvedValue(
      state('success'),
    );

    const result = await downloadFile(url, 'map.mcworld');

    expect(result).toEqual({ savedTo: 'android-downloads' });
    expect(NativeModules.TalflixDownload.downloadFile).toHaveBeenCalledWith(
      url,
      'map.mcworld',
    );
    expect(config).not.toHaveBeenCalled();
  });

  it('waits until the Android download finishes', async () => {
    jest.useFakeTimers();
    try {
      Platform.OS = 'android';
      const native = NativeModules.TalflixDownload;
      native.downloadFile.mockResolvedValue(7);
      native.getDownloadStatus
        .mockResolvedValueOnce(state('paused', 5, -1))
        .mockResolvedValueOnce(state('running', 10, 20))
        .mockResolvedValueOnce(state('success', 20, 20));
      const finished = jest.fn();
      const onProgress = jest.fn();
      const onEnqueued = jest.fn();
      const download = downloadFile(url, 'map.mcworld', {
        onProgress,
        onEnqueued,
      }).then(finished);

      await jest.advanceTimersByTimeAsync(0);
      expect(native.getDownloadStatus).toHaveBeenCalledWith(7);
      expect(finished).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(1000);
      await download;
      expect(finished).toHaveBeenCalledWith({ savedTo: 'android-downloads' });
      expect(onEnqueued).toHaveBeenCalledWith(7);
      expect(onProgress.mock.calls).toEqual([
        [{ status: 'paused', received: 5, total: null }],
        [{ status: 'running', received: 10, total: 20 }],
      ]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('reports failed and cancelled Android downloads separately', async () => {
    Platform.OS = 'android';
    const native = NativeModules.TalflixDownload;
    native.downloadFile.mockResolvedValue(7);

    native.getDownloadStatus.mockResolvedValue(state('failed'));
    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow();

    native.getDownloadStatus.mockResolvedValue(state('cancelled'));
    await expect(downloadFile(url, 'map.mcworld')).resolves.toBeNull();
  });
});
