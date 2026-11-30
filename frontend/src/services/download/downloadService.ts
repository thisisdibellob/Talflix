import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

export type AndroidDownloadState = {
  status: 'running' | 'paused' | 'success' | 'failed' | 'cancelled';
  received: number;
  /** 전체 크기를 아직 모르면 0 이하. */
  total: number;
};

export type DownloadProgress = {
  /** paused는 네트워크 연결을 기다리는 상태이며 Android에서만 생긴다. */
  status: 'running' | 'paused';
  received: number;
  /** 전체 크기를 모르면 null. */
  total: number | null;
};

type DownloadOptions = {
  onProgress?: (progress: DownloadProgress) => void;
  /** Android 시스템 다운로드에 등록된 직후 호출된다. 앱을 다시 켰을 때 이어서 확인하는 데 쓴다. */
  onEnqueued?: (downloadId: number) => void;
};

type TalflixDownloadModule = {
  downloadFile(url: string, fileName: string): Promise<number>;
  getDownloadStatus(downloadId: number): Promise<AndroidDownloadState>;
};

const talflixDownload = NativeModules.TalflixDownload as
  | TalflixDownloadModule
  | undefined;

/** 저장 위치. 완료 안내 문구는 화면에서 결정한다. */
export type DownloadResult = { savedTo: 'ios-files' | 'android-downloads' };

const STATUS_POLL_MS = 500;
const PROGRESS_INTERVAL_MS = 250;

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

function knownTotal(total: number): number | null {
  return total > 0 ? total : null;
}

async function downloadFileIOS(
  url: string,
  fileName: string,
  onProgress: DownloadOptions['onProgress'],
): Promise<void> {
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
    const request = ReactNativeBlobUtil.config({
      path: temporaryPath,
    }).fetch('GET', url);
    if (onProgress) {
      request.progress({ interval: PROGRESS_INTERVAL_MS }, (received, total) =>
        onProgress({
          status: 'running',
          received: Number(received),
          total: knownTotal(Number(total)),
        }),
      );
    }
    const res = await request;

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
  onProgress: DownloadOptions['onProgress'],
): Promise<boolean> {
  for (;;) {
    const { status, received, total } = await module.getDownloadStatus(
      downloadId,
    );
    if (status === 'success') return true;
    if (status === 'cancelled') return false;
    if (status === 'failed') {
      throw new Error('탈출맵 파일을 내려받지 못했습니다.');
    }
    onProgress?.({ status, received, total: knownTotal(total) });
    await new Promise<void>(resolve => setTimeout(resolve, STATUS_POLL_MS));
  }
}

function androidDownloads(): TalflixDownloadModule {
  if (!talflixDownload) {
    throw new Error('Android 다운로드 모듈을 불러오지 못했습니다.');
  }
  return talflixDownload;
}

export async function getAndroidDownloadState(
  downloadId: number,
): Promise<AndroidDownloadState> {
  return androidDownloads().getDownloadStatus(downloadId);
}

/** 이미 등록된 Android 다운로드가 끝날 때까지 기다린다. 사용자가 취소했으면 null. */
export async function resumeAndroidDownload(
  downloadId: number,
  onProgress?: DownloadOptions['onProgress'],
): Promise<DownloadResult | null> {
  const saved = await waitForAndroidDownload(
    androidDownloads(),
    downloadId,
    onProgress,
  );
  return saved ? { savedTo: 'android-downloads' } : null;
}

/** 파일 저장이 끝나면 저장 위치를, 사용자가 취소했으면 null을 반환한다. */
export async function downloadFile(
  url: string,
  fileName: string,
  { onProgress, onEnqueued }: DownloadOptions = {},
): Promise<DownloadResult | null> {
  if (Platform.OS !== 'android') {
    await downloadFileIOS(url, fileName, onProgress);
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

  const module = androidDownloads();
  const downloadId = await module.downloadFile(url, fileName);
  onEnqueued?.(downloadId);
  return resumeAndroidDownload(downloadId, onProgress);
}
