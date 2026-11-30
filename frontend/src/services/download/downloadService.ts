import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

type AndroidDownloadStatus = 'running' | 'success' | 'failed' | 'cancelled';

type TalflixDownloadModule = {
  downloadFile(url: string, fileName: string): Promise<number>;
  getDownloadStatus(downloadId: number): Promise<AndroidDownloadStatus>;
};

const talflixDownload = NativeModules.TalflixDownload as
  | TalflixDownloadModule
  | undefined;

/** 저장 위치. 완료 안내 문구는 화면에서 결정한다. */
export type DownloadResult = { savedTo: 'ios-files' | 'android-downloads' };

const STATUS_POLL_MS = 1000;

let downloadSequence = 0;

async function availableDocumentPath(fileName: string): Promise<string> {
  const directory = ReactNativeBlobUtil.fs.dirs.DocumentDir;
  const extensionIndex = fileName.lastIndexOf('.');
  const stem =
    extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  const extension = extensionIndex > 0 ? fileName.slice(extensionIndex) : '';
  let path = `${directory}/${fileName}`;
  let suffix = 1;

  while (await ReactNativeBlobUtil.fs.exists(path)) {
    path = `${directory}/${stem} (${suffix})${extension}`;
    suffix += 1;
  }

  return path;
}

async function downloadFileIOS(url: string, fileName: string): Promise<void> {
  const safeFileName = fileName
    .split(/[\\/]/)
    .pop()!
    .replace(/[:*?"<>|]/g, '_')
    .trim();
  if (!safeFileName || safeFileName === '.' || safeFileName === '..') {
    throw new Error('다운로드 파일명이 올바르지 않습니다.');
  }

  downloadSequence += 1;
  const temporaryPath = `${
    ReactNativeBlobUtil.fs.dirs.CacheDir
  }/talflix-download-${Date.now()}-${downloadSequence}.tmp`;

  try {
    const res = await ReactNativeBlobUtil.config({
      path: temporaryPath,
    }).fetch('GET', url);

    const status = res.info().status;
    if (status < 200 || status >= 300) {
      throw new Error('탈출맵 파일을 내려받지 못했습니다.');
    }

    const destination = await availableDocumentPath(safeFileName);
    await ReactNativeBlobUtil.fs.mv(temporaryPath, destination);
  } finally {
    await ReactNativeBlobUtil.fs.unlink(temporaryPath).catch(() => undefined);
  }
}

/** 파일 저장이 끝날 때까지 기다린다. 사용자가 알림에서 취소했으면 false. */
async function waitForAndroidDownload(
  module: TalflixDownloadModule,
  downloadId: number,
): Promise<boolean> {
  for (;;) {
    const status = await module.getDownloadStatus(downloadId);
    if (status === 'success') return true;
    if (status === 'cancelled') return false;
    if (status === 'failed') {
      throw new Error('탈출맵 파일을 내려받지 못했습니다.');
    }
    await new Promise<void>(resolve => setTimeout(resolve, STATUS_POLL_MS));
  }
}

/** 파일 저장이 끝나면 저장 위치를, 사용자가 취소했으면 null을 반환한다. */
export async function downloadFile(
  url: string,
  fileName: string,
): Promise<DownloadResult | null> {
  if (Platform.OS !== 'android') {
    await downloadFileIOS(url, fileName);
    return { savedTo: 'ios-files' };
  }

  if (Number(Platform.Version) <= 28) {
    const permission = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      {
        title: '파일 저장 권한',
        message: '탈출맵을 다운로드 폴더에 저장하려면 권한이 필요합니다.',
        buttonPositive: '허용',
        buttonNegative: '취소',
      },
    );

    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('파일 저장 권한이 필요합니다.');
    }
  }

  if (!talflixDownload) {
    throw new Error('Android 다운로드 모듈을 불러오지 못했습니다.');
  }

  const downloadId = await talflixDownload.downloadFile(url, fileName);
  const saved = await waitForAndroidDownload(talflixDownload, downloadId);
  return saved ? { savedTo: 'android-downloads' } : null;
}
