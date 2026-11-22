import { Alert, NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { downloadFile } from '../src/services/download/downloadService';

jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  NativeModules: { TalflixDownload: { downloadFile: jest.fn() } },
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
    await downloadFile(url, '탈출맵.mcworld');

    expect(fetchFile).toHaveBeenCalledWith('GET', url);
    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(), '/documents/탈출맵.mcworld',
    );
    expect(fs.unlink).toHaveBeenCalledTimes(1);
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
    expect(Share.share).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      '다운로드 완료', expect.stringContaining('나의 iPhone → Talflix'),
    );
  });

  it('preserves existing downloads by adding a number before the extension', async () => {
    fs.exists.mockImplementation(async path =>
      ['/documents/map.mcworld', '/documents/map (1).mcworld'].includes(path),
    );

    await downloadFile(url, 'map.mcworld');

    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(), '/documents/map (2).mcworld',
    );
  });

  it('does not publish an HTTP error response as a downloaded map', async () => {
    fetchFile.mockResolvedValue({ info: () => ({ status: 403 }) });

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow();

    expect(fs.mv).not.toHaveBeenCalled();
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('cleans up partial downloads after a network failure', async () => {
    fetchFile.mockRejectedValue(new Error('Network failure'));

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow('Network failure');

    expect(fs.mv).not.toHaveBeenCalled();
    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('reports save failures without claiming the download completed', async () => {
    fs.mv.mockRejectedValue(new Error('Disk full'));

    await expect(downloadFile(url, 'map.mcworld')).rejects.toThrow('Disk full');

    expect(fs.unlink).toHaveBeenCalledWith(temporaryPath());
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('keeps the saved file name inside the documents directory', async () => {
    await downloadFile(url, '../../map.mcworld');

    expect(fs.mv).toHaveBeenCalledWith(
      temporaryPath(), '/documents/map.mcworld',
    );
  });

  it('continues to use the native download manager on Android', async () => {
    Platform.OS = 'android';

    await downloadFile(url, 'map.mcworld');

    expect(NativeModules.TalflixDownload.downloadFile).toHaveBeenCalledWith(
      url, 'map.mcworld',
    );
    expect(config).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
