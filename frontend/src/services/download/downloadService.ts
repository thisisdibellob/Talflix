import {
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';

type TalflixDownloadModule = {
  downloadFile(url: string, fileName: string): Promise<number>;
};

const talflixDownload = NativeModules.TalflixDownload as
  | TalflixDownloadModule
  | undefined;

export async function downloadFile(
  url: string,
  fileName: string,
): Promise<void> {
  if (Platform.OS !== 'android') {
    await Linking.openURL(url);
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
