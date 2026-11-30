import { Linking, Share } from 'react-native';

const PACKAGE_NAME = 'com.thisisdebellob.talflix';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PACKAGE_NAME}`;

/** Play 스토어 앱으로 앱 페이지를 열고, 실패하면 웹 페이지를 연다. */
export async function openPlayStoreListing(): Promise<void> {
  try {
    await Linking.openURL(`market://details?id=${PACKAGE_NAME}`);
  } catch {
    await Linking.openURL(PLAY_STORE_URL);
  }
}

export function shareApp() {
  return Share.share({
    message: `탈플릭스에서 탈출맵을 찾아보세요!\n${PLAY_STORE_URL}`,
  });
}
