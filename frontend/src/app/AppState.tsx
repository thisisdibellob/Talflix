import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { refreshAuthentication } from '../services/api/apiClient';
import {
  loadNumberList,
  saveNumberList,
  storageKeys,
} from '../services/storage/preferences';
import * as memberService from '../services/member/memberService';
import type { Member } from '../services/member/memberService';
import {
  signInWithGoogle,
  signOutFromGoogle,
} from '../services/member/googleSignInService';
import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
  subscribeToAuthCleared,
} from '../services/member/authStorage';

type AppStateValue = {
  ready: boolean;
  favorites: number[];
  likes: number[];
  userLikes: number[];
  profileImage: number;
  profileName: string;
  member: Member | null;
  isAuthenticated: boolean;
  toggleFavorite: (code: number) => void;
  toggleLike: (code: number) => void;
  recordDownloadPreference: (genres: string) => void;
  updateProfile: (image: number, name: string) => void;
  signup: (
    email: string,
    password: string,
    passwordConfirm: string,
    name: string,
  ) => Promise<memberService.SignupResult>;
  resendSignupVerification: (
    email: string,
  ) => Promise<memberService.SignupResult>;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: () => Promise<void>;
  ensureAuthentication: () => Promise<boolean>;
  loadMember: () => Promise<void>;
  logout: () => Promise<void>;
  withdraw: () => Promise<void>;
};

const AppStateContext = createContext<AppStateValue | null>(null);
const emptyUserLikes = () => Array.from({ length: 12 }, () => 0);
function isExpired(expiresAt: string | null) {
  if (!expiresAt) {
    return true;
  }
  const expiresAtMillis = Date.parse(expiresAt);
  return Number.isNaN(expiresAtMillis) || expiresAtMillis <= Date.now();
}

export function AppStateProvider({ children }: React.PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [likes, setLikes] = useState<number[]>([]);
  const [userLikes, setUserLikes] = useState<number[]>(emptyUserLikes);
  const [profileImage, setProfileImage] = useState(0);
  const [profileName, setProfileName] = useState('유저1730501');
  const [member, setMember] = useState<Member | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const saveAuth = useCallback(async (result: memberService.AuthResult) => {
    setIsAuthenticated(true);
    setMember(result.member);
    setProfileName(result.member.name);
    await Promise.all([
      saveStoredTokens(result),
      AsyncStorage.setItem(storageKeys.profileName, result.member.name),
    ]);
  }, []);

  const clearAuth = useCallback(async () => {
    setIsAuthenticated(false);
    setMember(null);
    await clearStoredTokens();
  }, []);

  useEffect(
    () =>
      subscribeToAuthCleared(() => {
        setIsAuthenticated(false);
        setMember(null);
      }),
    [],
  );

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const [
          savedFavorites,
          savedLikes,
          savedUserLikes,
          savedImage,
          savedName,
          savedTokens,
        ] = await Promise.all([
          loadNumberList(storageKeys.favorites),
          loadNumberList(storageKeys.likes),
          loadNumberList(storageKeys.userLikes),
          AsyncStorage.getItem(storageKeys.profileImage),
          AsyncStorage.getItem(storageKeys.profileName),
          loadStoredTokens(),
        ]);

        if (!mounted) {
          return;
        }

        setFavorites(savedFavorites);
        setLikes(savedLikes);
        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
        if (savedTokens && !isExpired(savedTokens.refreshTokenExpiresAt)) {
          setIsAuthenticated(true);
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
  }, [clearAuth]);

  const toggleListValue = useCallback(
    (code: number, type: 'favorite' | 'like') => {
      const setter = type === 'favorite' ? setFavorites : setLikes;
      const key =
        type === 'favorite' ? storageKeys.favorites : storageKeys.likes;
      setter(previous => {
        const next = previous.includes(code)
          ? previous.filter(item => item !== code)
          : [...previous, code];
        saveNumberList(key, next);
        return next;
      });
    },
    [],
  );

  const recordDownloadPreference = useCallback((genres: string) => {
    setUserLikes(previous => {
      const next = previous.map((value, index) =>
        genres[index] === '2' ? value + 1 : value,
      );
      const normalized = next.map(value => (value > 10 ? 0 : value));
      saveNumberList(storageKeys.userLikes, normalized);
      return normalized;
    });
  }, []);

  const updateProfile = useCallback((image: number, name: string) => {
    setProfileImage(image);
    setProfileName(name);
    Promise.all([
      AsyncStorage.setItem(storageKeys.profileImage, String(image)),
      AsyncStorage.setItem(storageKeys.profileName, name),
    ]);
  }, []);

  const signup = useCallback(
    async (
      email: string,
      password: string,
      passwordConfirm: string,
      name: string,
    ) => {
      return memberService.signup(email, password, passwordConfirm, name);
    },
    [],
  );

  const resendSignupVerification = useCallback(async (email: string) => {
    return memberService.resendSignupVerification(email);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      await saveAuth(await memberService.login(email, password));
    },
    [saveAuth],
  );

  const googleLogin = useCallback(async () => {
    await saveAuth(await signInWithGoogle());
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
        if (error instanceof memberService.ApiError && error.status === 401) {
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
    const loadedMember = await memberService.getMe();
    setMember(loadedMember);
    setProfileName(loadedMember.name);
  }, []);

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
      if (error instanceof memberService.ApiError && error.status === 401) {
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

  const value = useMemo<AppStateValue>(
    () => ({
      ready,
      favorites,
      likes,
      userLikes,
      profileImage,
      profileName,
      member,
      isAuthenticated,
      toggleFavorite: code => toggleListValue(code, 'favorite'),
      toggleLike: code => toggleListValue(code, 'like'),
      recordDownloadPreference,
      updateProfile,
      signup,
      resendSignupVerification,
      login,
      googleLogin,
      ensureAuthentication,
      loadMember,
      logout,
      withdraw,
    }),
    [
      favorites,
      ensureAuthentication,
      likes,
      login,
      googleLogin,
      loadMember,
      logout,
      member,
      isAuthenticated,
      profileImage,
      profileName,
      ready,
      recordDownloadPreference,
      toggleListValue,
      updateProfile,
      userLikes,
      signup,
      resendSignupVerification,
      withdraw,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return value;
}
