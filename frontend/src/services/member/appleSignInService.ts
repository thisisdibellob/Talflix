import { Platform } from 'react-native';
import {
  appleAuth,
  type AppleRequestResponseFullName,
} from '@invertase/react-native-apple-authentication';
import { loginWithOAuth } from './memberService';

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

export async function signInWithApple() {
  if (Platform.OS !== 'ios' || !appleAuth.isSupported) {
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

    return loginWithOAuth('apple', response.identityToken, {
      nonce: response.nonce,
      name: displayName(response.fullName),
    });
  } catch (reason) {
    if (isAppleCancellation(reason)) {
      throw new AppleSignInCancelledError();
    }
    throw reason;
  }
}
