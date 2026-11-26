import { Platform } from 'react-native';
import {
  appleAuth,
  type AppleRequestResponseFullName,
} from '@invertase/react-native-apple-authentication';
import { linkOAuthAccount, loginWithOAuth } from './memberService';

export class AppleSignInCancelledError extends Error {
  constructor() {
    super('Apple 로그인이 취소되었습니다.');
    this.name = 'AppleSignInCancelledError';
  }
}

function displayName(fullName: AppleRequestResponseFullName | null) {
  if (!fullName) {
    return undefined;
  }

  const name = [fullName.givenName, fullName.familyName]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(' ')
    .trim();
  return name || undefined;
}

function isAppleCancellation(reason: unknown) {
  return (
    typeof reason === 'object' &&
    reason !== null &&
    'code' in reason &&
    String(reason.code) === appleAuth.Error.CANCELED
  );
}

/** Apple 로그인 기능을 쓸 수 있는 기기인지. */
export function isAppleSignInAvailable() {
  return Platform.OS === 'ios' && appleAuth.isSupported;
}

async function requestAppleCredential() {
  if (!isAppleSignInAvailable()) {
    throw new Error('이 기기에서는 Apple 로그인을 사용할 수 없습니다.');
  }

  try {
    const response = await appleAuth.performRequest({
      requestedOperation: appleAuth.Operation.LOGIN,
      requestedScopes: [appleAuth.Scope.FULL_NAME, appleAuth.Scope.EMAIL],
    });

    if (!response.identityToken) {
      throw new Error('Apple ID 토큰을 받지 못했습니다.');
    }
    if (!response.nonce) {
      throw new Error('Apple 로그인 nonce를 받지 못했습니다.');
    }

    return {
      idToken: response.identityToken,
      details: { nonce: response.nonce, name: displayName(response.fullName) },
    };
  } catch (reason) {
    if (isAppleCancellation(reason)) {
      throw new AppleSignInCancelledError();
    }
    throw reason;
  }
}

export async function signInWithApple() {
  const { idToken, details } = await requestAppleCredential();
  return loginWithOAuth('apple', idToken, details);
}

/** 로그인한 계정에 Apple 계정을 연결한다. */
export async function linkAppleAccount() {
  const { idToken, details } = await requestAppleCredential();
  await linkOAuthAccount('apple', idToken, details);
}
