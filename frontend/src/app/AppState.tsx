import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  loadNumberList,
  saveNumberList,
  storageKeys,
} from '../services/storage/preferences';
import * as memberService from '../services/member/memberService';
import type { Member } from '../services/member/memberService';

type AppStateValue = {
  ready: boolean;
  favorites: number[];
  likes: number[];
  userLikes: number[];
  profileImage: number;
  profileName: string;
  member: Member | null;
  toggleFavorite: (code: number) => void;
  toggleLike: (code: number) => void;
  recordDownloadPreference: (genres: string) => void;
  updateProfile: (image: number, name: string) => void;
  signup: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  withdraw: () => Promise<void>;
};

const AppStateContext = createContext<AppStateValue | null>(null);
const emptyUserLikes = () => Array.from({ length: 12 }, () => 0);
const ACCESS_TOKEN_REFRESH_THRESHOLD_MS = 5 * 60 * 1000;

function shouldRefreshAccessToken(expiresAt: string | null) {
  if (!expiresAt) {
    return true;
  }
  const expiresAtMillis = Date.parse(expiresAt);
  return (
    Number.isNaN(expiresAtMillis) ||
    expiresAtMillis - Date.now() <= ACCESS_TOKEN_REFRESH_THRESHOLD_MS
  );
}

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
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);

  const saveAuth = useCallback(async (result: memberService.AuthResult) => {
    setAuthToken(result.accessToken);
    setRefreshToken(result.refreshToken);
    setMember(result.member);
    setProfileName(result.member.name);
    await Promise.all([
      AsyncStorage.setItem(storageKeys.authToken, result.accessToken),
      AsyncStorage.setItem(
        storageKeys.accessTokenExpiresAt,
        result.accessTokenExpiresAt,
      ),
      AsyncStorage.setItem(storageKeys.refreshToken, result.refreshToken),
      AsyncStorage.setItem(
        storageKeys.refreshTokenExpiresAt,
        result.refreshTokenExpiresAt,
      ),
      AsyncStorage.setItem(storageKeys.profileName, result.member.name),
    ]);
  }, []);

  const clearAuth = useCallback(async () => {
    setAuthToken(null);
    setRefreshToken(null);
    setMember(null);
    await Promise.all([
      AsyncStorage.removeItem(storageKeys.authToken),
      AsyncStorage.removeItem(storageKeys.accessTokenExpiresAt),
      AsyncStorage.removeItem(storageKeys.refreshToken),
      AsyncStorage.removeItem(storageKeys.refreshTokenExpiresAt),
    ]);
  }, []);

  useEffect(() => {
    Promise.all([
      loadNumberList(storageKeys.favorites),
      loadNumberList(storageKeys.likes),
      loadNumberList(storageKeys.userLikes),
      AsyncStorage.getItem(storageKeys.profileImage),
      AsyncStorage.getItem(storageKeys.profileName),
      AsyncStorage.getItem(storageKeys.authToken),
      AsyncStorage.getItem(storageKeys.accessTokenExpiresAt),
      AsyncStorage.getItem(storageKeys.refreshToken),
      AsyncStorage.getItem(storageKeys.refreshTokenExpiresAt),
    ]).then(
      async ([
        savedFavorites,
        savedLikes,
        savedUserLikes,
        savedImage,
        savedName,
        savedAccessToken,
        savedAccessTokenExpiresAt,
        savedRefreshToken,
        savedRefreshTokenExpiresAt,
      ]) => {
        setFavorites(savedFavorites);
        setLikes(savedLikes);
        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
        if (savedAccessToken && savedRefreshToken) {
          if (isExpired(savedRefreshTokenExpiresAt)) {
            await clearAuth();
            setReady(true);
            return;
          }
          try {
            if (shouldRefreshAccessToken(savedAccessTokenExpiresAt)) {
              await saveAuth(
                await memberService.refreshSession(savedRefreshToken),
              );
            } else {
              try {
                const restoredMember = await memberService.getMe(
                  savedAccessToken,
                );
                setAuthToken(savedAccessToken);
                setRefreshToken(savedRefreshToken);
                setMember(restoredMember);
              } catch (error) {
                if (
                  error instanceof memberService.ApiError &&
                  error.status === 401
                ) {
                  await saveAuth(
                    await memberService.refreshSession(savedRefreshToken),
                  );
                } else {
                  throw error;
                }
              }
            }
          } catch (error) {
            if (
              error instanceof memberService.ApiError &&
              error.status === 401
            ) {
              await clearAuth();
            }
          }
        } else if (savedAccessToken || savedRefreshToken) {
          await clearAuth();
        }
        setReady(true);
      },
    );
  }, [clearAuth, saveAuth]);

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
    async (email: string, password: string, name: string) => {
      await saveAuth(await memberService.signup(email, password, name));
    },
    [saveAuth],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await saveAuth(await memberService.login(email, password));
    },
    [saveAuth],
  );

  const logout = useCallback(async () => {
    if (!refreshToken) {
      await clearAuth();
      return;
    }
    try {
      await memberService.logout(refreshToken);
      await clearAuth();
    } catch (error) {
      if (error instanceof memberService.ApiError && error.status === 401) {
        await clearAuth();
        return;
      }
      throw error;
    }
  }, [clearAuth, refreshToken]);

  const withdraw = useCallback(async () => {
    if (!authToken) {
      return;
    }
    await memberService.withdraw(authToken);
    await clearAuth();
  }, [authToken, clearAuth]);

  const value = useMemo<AppStateValue>(
    () => ({
      ready,
      favorites,
      likes,
      userLikes,
      profileImage,
      profileName,
      member,
      toggleFavorite: code => toggleListValue(code, 'favorite'),
      toggleLike: code => toggleListValue(code, 'like'),
      recordDownloadPreference,
      updateProfile,
      signup,
      login,
      logout,
      withdraw,
    }),
    [
      favorites,
      likes,
      login,
      logout,
      member,
      profileImage,
      profileName,
      ready,
      recordDownloadPreference,
      toggleListValue,
      updateProfile,
      userLikes,
      signup,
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
