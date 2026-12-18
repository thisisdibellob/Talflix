import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { ApiError, refreshAuthentication } from '../../services/api/apiClient';
import {
  linkAppleAccount,
  signInWithApple,
} from '../../services/member/appleSignInService';
import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
  subscribeToAuthCleared,
} from '../../services/member/authStorage';
import {
  linkGoogleAccount,
  signInWithGoogle,
  signOutFromGoogle,
} from '../../services/member/googleSignInService';
import * as memberService from '../../services/member/memberService';
import type { AuthResult, Member } from '../../services/member/memberService';
import { removeLegacyData } from '../../services/storage/preferences';
import { useMemberMapsStore } from './MemberMapsProvider';
import { useProfile } from './ProfileProvider';

type AuthValue = {
  /** 저장된 세션 복원이 끝났는지 여부. */
  ready: boolean;
  member: Member | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: () => Promise<void>;
  appleLogin: () => Promise<void>;
  /** 로그인한 계정에 소셜 계정을 연결하고 회원 정보를 다시 불러온다. */
  linkAccount: (provider: memberService.OAuthProvider) => Promise<void>;
  /** 토큰이 유효한지 확인하고 필요하면 갱신한다. 로그인이 필요하면 false. */
  ensureAuthentication: () => Promise<boolean>;
  /** 회원 정보만 다시 불러온다. */
  refreshMember: () => Promise<void>;
  /** 회원 정보와 찜/좋아요/다운로드 목록을 다시 불러온다. */
  loadMember: () => Promise<void>;
  logout: () => Promise<void>;
  withdraw: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

function isExpired(expiresAt: string | null) {
  if (!expiresAt) {
    return true;
  }
  const expiresAtMillis = Date.parse(expiresAt);
  return Number.isNaN(expiresAtMillis) || expiresAtMillis <= Date.now();
}

export function AuthProvider({ children }: React.PropsWithChildren) {
  const memberMaps = useMemberMapsStore();
  const { setProfileName } = useProfile();
  const [ready, setReady] = useState(false);
  const [member, setMember] = useState<Member | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const resetSession = useCallback(() => {
    setIsAuthenticated(false);
    setMember(null);
    memberMaps.reset();
  }, [memberMaps]);

  // API 계층이 토큰을 지운 경우(갱신 실패 등)에도 화면 상태를 맞춘다.
  useEffect(() => subscribeToAuthCleared(resetSession), [resetSession]);

  const clearAuth = useCallback(async () => {
    resetSession();
    await clearStoredTokens();
  }, [resetSession]);

  const saveAuth = useCallback(
    async (result: AuthResult) => {
      memberMaps.beginSession();
      setIsAuthenticated(true);
      setMember(result.member);
      setProfileName(result.member.name);
      await saveStoredTokens(result);
      await setProfileName(result.member.name, { persist: true });
      try {
        await memberMaps.refresh();
      } catch {
        memberMaps.clearMaps();
      }
    },
    [memberMaps, setProfileName],
  );

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        await removeLegacyData();
        const savedTokens = await loadStoredTokens();
        if (!mounted) {
          return;
        }

        if (savedTokens && !isExpired(savedTokens.refreshTokenExpiresAt)) {
          setIsAuthenticated(true);
          // 회원 맵 동기화는 서버 응답이 늦을 수 있으므로 기다리지 않는다.
          // ready가 이 요청에 묶이면 서버가 켜지기 전까지 탭 이동이 막힌다.
          memberMaps.refresh().catch(() => {
            memberMaps.clearMaps();
          });
        } else {
          await clearAuth();
        }
      } catch {
        if (mounted) {
          setIsAuthenticated(false);
          setMember(null);
          Alert.alert(
            '저장소 오류',
            '저장된 정보를 불러오지 못했습니다. 비로그인 상태로 시작합니다.',
          );
        }
      } finally {
        if (mounted) {
          setReady(true);
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [clearAuth, memberMaps]);

  const login = useCallback(
    async (email: string, password: string) => {
      await saveAuth(await memberService.login(email, password));
    },
    [saveAuth],
  );

  const googleLogin = useCallback(async () => {
    await saveAuth(await signInWithGoogle());
  }, [saveAuth]);

  const appleLogin = useCallback(async () => {
    await saveAuth(await signInWithApple());
  }, [saveAuth]);

  const ensureAuthentication = useCallback(async () => {
    const tokens = await loadStoredTokens();
    if (!tokens || isExpired(tokens.refreshTokenExpiresAt)) {
      await clearAuth();
      return false;
    }
    if (isExpired(tokens.accessTokenExpiresAt)) {
      try {
        await refreshAuthentication();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await clearAuth();
          return false;
        }
        throw error;
      }
    }
    setIsAuthenticated(true);
    return true;
  }, [clearAuth]);

  const loadMember = useCallback(async () => {
    const [loadedMember] = await Promise.all([
      memberService.getMe(),
      memberMaps.refresh(),
    ]);
    setMember(loadedMember);
    setProfileName(loadedMember.name);
  }, [memberMaps, setProfileName]);

  const refreshMember = useCallback(async () => {
    setMember(await memberService.getMe());
  }, []);

  const linkAccount = useCallback(
    async (provider: memberService.OAuthProvider) => {
      await (provider === 'google' ? linkGoogleAccount() : linkAppleAccount());
      await refreshMember();
    },
    [refreshMember],
  );

  const clearLogoutState = useCallback(async () => {
    await Promise.all([clearAuth(), signOutFromGoogle()]);
  }, [clearAuth]);

  const logout = useCallback(async () => {
    const tokens = await loadStoredTokens();
    if (!tokens) {
      await clearLogoutState();
      return;
    }
    try {
      await memberService.logout(tokens.refreshToken);
      await clearLogoutState();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearLogoutState();
        return;
      }
      throw error;
    }
  }, [clearLogoutState]);

  const withdraw = useCallback(async () => {
    await memberService.withdraw();
    await clearLogoutState();
  }, [clearLogoutState]);

  const value = useMemo<AuthValue>(
    () => ({
      ready,
      member,
      isAuthenticated,
      login,
      googleLogin,
      appleLogin,
      linkAccount,
      ensureAuthentication,
      refreshMember,
      loadMember,
      logout,
      withdraw,
    }),
    [
      ready,
      member,
      isAuthenticated,
      login,
      googleLogin,
      appleLogin,
      linkAccount,
      ensureAuthentication,
      refreshMember,
      loadMember,
      logout,
      withdraw,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
