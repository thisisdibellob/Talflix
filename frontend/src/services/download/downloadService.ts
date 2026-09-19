import {
  Alert,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Share,
} from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

type TalflixDownloadModule = {
  downloadFile(url: string, fileName: string): Promise<number>;
};

const talflixDownload = NativeModules.TalflixDownload as
  | TalflixDownloadModule
  | undefined;

function confirmShareGuide(): Promise<void> {
  return new Promise(resolve => {
    Alert.alert(
      '탈출맵 다운로드',
      '잠시 후 공유 시트가 열리면 "파일에 저장"을 선택해야 다운로드가 완료됩니다.',
      [{ text: '확인', onPress: () => resolve() }],
    );
  });
}

async function downloadFileIOS(url: string, fileName: string): Promise<void> {
  const destPath = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;

  const res = await ReactNativeBlobUtil.config({
    path: destPath,
  }).fetch('GET', url);

  const status = res.info().status;
  if (status < 200 || status >= 300) {
    await ReactNativeBlobUtil.fs.unlink(res.path()).catch(() => undefined);
    throw new Error('탈출맵 파일을 내려받지 못했습니다.');
  }

  await confirmShareGuide();

  try {
    await Share.share({ url: `file://${res.path()}` });
  } finally {
    await ReactNativeBlobUtil.fs.unlink(res.path()).catch(() => undefined);
  }
}

export async function downloadFile(
  url: string,
  fileName: string,
): Promise<void> {
  if (Platform.OS !== 'android') {
    await downloadFileIOS(url, fileName);
    return;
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

  await talflixDownload.downloadFile(url, fileName);
}
