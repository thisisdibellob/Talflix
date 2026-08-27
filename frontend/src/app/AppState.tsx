import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppState as ReactNativeAppState,
  type AppStateStatus,
} from 'react-native';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

  const saveAuth = useCallback(async (result: memberService.AuthResult) => {
    setMember(result.member);
    setProfileName(result.member.name);
    await Promise.all([
      saveStoredTokens(result),
      AsyncStorage.setItem(storageKeys.profileName, result.member.name),
    ]);
  }, []);

  const clearAuth = useCallback(async () => {
    setMember(null);
    await clearStoredTokens();
  }, []);

  useEffect(() => subscribeToAuthCleared(() => setMember(null)), []);

  useEffect(() => {
    Promise.all([
      loadNumberList(storageKeys.favorites),
      loadNumberList(storageKeys.likes),
      loadNumberList(storageKeys.userLikes),
      AsyncStorage.getItem(storageKeys.profileImage),
      AsyncStorage.getItem(storageKeys.profileName),
      loadStoredTokens(),
    ]).then(
      async ([
        savedFavorites,
        savedLikes,
        savedUserLikes,
        savedImage,
        savedName,
        savedTokens,
      ]) => {
        setFavorites(savedFavorites);
        setLikes(savedLikes);
        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
        if (savedTokens) {
          if (isExpired(savedTokens.refreshTokenExpiresAt)) {
            await clearAuth();
            setReady(true);
            return;
          }
          try {
            if (shouldRefreshAccessToken(savedTokens.accessTokenExpiresAt)) {
              await refreshAuthentication();
              setMember(await memberService.getMe());
            } else {
              setMember(await memberService.getMe());
            }
          } catch (error) {
            if (
              error instanceof memberService.ApiError &&
              error.status === 401
            ) {
              await clearAuth();
            }
          }
        } else {
          await clearAuth();
        }
        setReady(true);
      },
    );
  }, [clearAuth]);

  const nativeAppState = useRef<AppStateStatus>(
    ReactNativeAppState.currentState,
  );

  useEffect(() => {
    let mounted = true;
    const subscription = ReactNativeAppState.addEventListener(
      'change',
      async nextState => {
        const previousState = nativeAppState.current;
        nativeAppState.current = nextState;
        const returnedToForeground =
          /inactive|background/.test(previousState) && nextState === 'active';
        if (!returnedToForeground) {
          return;
        }

        try {
          const tokens = await loadStoredTokens();
          if (!tokens || isExpired(tokens.refreshTokenExpiresAt)) {
            await clearAuth();
            return;
          }
          if (!shouldRefreshAccessToken(tokens.accessTokenExpiresAt)) {
            return;
          }

          await refreshAuthentication();
          const refreshedMember = await memberService.getMe();
          if (mounted) {
            setMember(refreshedMember);
          }
        } catch (error) {
          if (
            error instanceof memberService.ApiError &&
            error.status === 401
          ) {
            await clearAuth();
          }
        }
      },
    );

    return () => {
      mounted = false;
      subscription.remove();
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
    const tokens = await loadStoredTokens();
    if (!tokens) {
      await clearAuth();
      return;
    }
    try {
      await memberService.logout(tokens.refreshToken);
      await clearAuth();
    } catch (error) {
      if (error instanceof memberService.ApiError && error.status === 401) {
        await clearAuth();
        return;
      }
      throw error;
    }
  }, [clearAuth]);

  const withdraw = useCallback(async () => {
    await memberService.withdraw();
    await clearAuth();
  }, [clearAuth]);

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
