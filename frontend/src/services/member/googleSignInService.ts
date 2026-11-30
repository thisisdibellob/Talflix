import { Platform } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { googleOAuthConfig } from '../../config/oauthConfig';
import { linkOAuthAccount, loginWithOAuth } from './memberService';

let configured = false;

export class GoogleSignInCancelledError extends Error {
  constructor() {
    super('Google 로그인이 취소되었습니다.');
    this.name = 'GoogleSignInCancelledError';
  }
}

function configureGoogleSignIn() {
  if (!googleOAuthConfig.webClientId) {
    throw new Error(
      'Google 로그인이 설정되지 않았습니다. Google Web Client ID를 등록해 주세요.',
    );
  }
  if (Platform.OS === 'ios' && !googleOAuthConfig.iosClientId) {
    throw new Error(
      'iOS Google 로그인이 설정되지 않았습니다. Google iOS Client ID를 등록해 주세요.',
    );
  }
  if (configured) {
    return;
  }

  GoogleSignin.configure({
    webClientId: googleOAuthConfig.webClientId,
    ...(googleOAuthConfig.iosClientId
      ? { iosClientId: googleOAuthConfig.iosClientId }
      : {}),
  });
  configured = true;
}

async function requestGoogleIdToken({ chooseAccount = false } = {}) {
  configureGoogleSignIn();
  if (chooseAccount) {
    // 기기에 남은 이전 Google 로그인이 있으면 선택 창 없이 그 계정이 바로 쓰인다.
    await GoogleSignin.signOut();
  }
  if (Platform.OS === 'android') {
    await GoogleSignin.hasPlayServices({
      showPlayServicesUpdateDialog: true,
    });
  }

  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') {
    throw new GoogleSignInCancelledError();
  }
  if (!response.data.idToken) {
    throw new Error('Google ID 토큰을 받지 못했습니다.');
  }
  return response.data.idToken;
}

export async function signInWithGoogle() {
  return loginWithOAuth('google', await requestGoogleIdToken());
}

/** 로그인한 계정에 Google 계정을 연결한다. */
export async function linkGoogleAccount() {
  await linkOAuthAccount(
    'google',
    await requestGoogleIdToken({ chooseAccount: true }),
  );
}

export async function signOutFromGoogle() {
  configureGoogleSignIn();
  await GoogleSignin.signOut();
}
