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

type AppStateValue = {
  ready: boolean;
  favorites: number[];
  likes: number[];
  userLikes: number[];
  profileImage: number;
  profileName: string;
  toggleFavorite: (code: number) => void;
  toggleLike: (code: number) => void;
  recordDownloadPreference: (genres: string) => void;
  updateProfile: (image: number, name: string) => void;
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

  useEffect(() => {
    Promise.all([
      loadNumberList(storageKeys.favorites),
      loadNumberList(storageKeys.likes),
      loadNumberList(storageKeys.userLikes),
      AsyncStorage.getItem(storageKeys.profileImage),
      AsyncStorage.getItem(storageKeys.profileName),
    ]).then(
      ([savedFavorites, savedLikes, savedUserLikes, savedImage, savedName]) => {
        setFavorites(savedFavorites);
        setLikes(savedLikes);
        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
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

  const value = useMemo<AppStateValue>(
    () => ({
      ready,
      favorites,
      likes,
      userLikes,
      profileImage,
      profileName,
      toggleFavorite: code => toggleListValue(code, 'favorite'),
      toggleLike: code => toggleListValue(code, 'like'),
      recordDownloadPreference,
      updateProfile,
    }),
    [
      favorites,
      likes,
      profileImage,
      profileName,
      ready,
      recordDownloadPreference,
      toggleListValue,
      updateProfile,
      userLikes,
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
