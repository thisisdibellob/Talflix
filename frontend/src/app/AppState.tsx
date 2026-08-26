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

export function AppStateProvider({ children }: React.PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [likes, setLikes] = useState<number[]>([]);
  const [userLikes, setUserLikes] = useState<number[]>(emptyUserLikes);
  const [profileImage, setProfileImage] = useState(0);
  const [profileName, setProfileName] = useState('유저1730501');
  const [member, setMember] = useState<Member | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      loadNumberList(storageKeys.favorites),
      loadNumberList(storageKeys.likes),
      loadNumberList(storageKeys.userLikes),
      AsyncStorage.getItem(storageKeys.profileImage),
      AsyncStorage.getItem(storageKeys.profileName),
      AsyncStorage.getItem(storageKeys.authToken),
    ]).then(
      async ([savedFavorites, savedLikes, savedUserLikes, savedImage, savedName, savedToken]) => {
        setFavorites(savedFavorites);
        setLikes(savedLikes);
        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
        if (savedToken) {
          try {
            const restoredMember = await memberService.getMe(savedToken);
            setAuthToken(savedToken);
            setMember(restoredMember);
          } catch {
            await AsyncStorage.removeItem(storageKeys.authToken);
          }
        }
        setReady(true);
      },
    );
  }, []);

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

  const saveAuth = useCallback(async (result: memberService.AuthResult) => {
    setAuthToken(result.accessToken);
    setMember(result.member);
    setProfileName(result.member.name);
    await Promise.all([
      AsyncStorage.setItem(storageKeys.authToken, result.accessToken),
      AsyncStorage.setItem(storageKeys.profileName, result.member.name),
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

  const clearAuth = useCallback(async () => {
    setAuthToken(null);
    setMember(null);
    await AsyncStorage.removeItem(storageKeys.authToken);
  }, []);

  const logout = useCallback(async () => {
    if (!authToken) {
      await clearAuth();
      return;
    }
    try {
      await memberService.logout(authToken);
      await clearAuth();
    } catch (error) {
      if (error instanceof memberService.ApiError && error.status === 401) {
        await clearAuth();
        return;
      }
      throw error;
    }
  }, [authToken, clearAuth]);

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
