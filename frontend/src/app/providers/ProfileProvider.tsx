import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { storageKeys } from '../../services/storage/preferences';

type ProfileValue = {
  profileImage: number;
  profileName: string;
  /** 설정 화면에서 바꾼 값을 저장한다. */
  updateProfile: (image: number, name: string) => void;
  /** 회원 정보의 이름을 프로필에 반영한다. */
  setProfileName: (
    name: string,
    options?: { persist?: boolean },
  ) => Promise<void>;
};

const DEFAULT_PROFILE_NAME = '유저1730501';
const ProfileContext = createContext<ProfileValue | null>(null);

/** 기기에만 저장되는 프로필(사진 번호, 표시 이름). */
export function ProfileProvider({ children }: React.PropsWithChildren) {
  const [profileImage, setProfileImage] = useState(0);
  const [profileName, setName] = useState(DEFAULT_PROFILE_NAME);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      AsyncStorage.getItem(storageKeys.profileImage),
      AsyncStorage.getItem(storageKeys.profileName),
    ])
      .then(([savedImage, savedName]) => {
        if (mounted) {
          setProfileImage(Number(savedImage ?? 0));
          setName(savedName || DEFAULT_PROFILE_NAME);
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const updateProfile = useCallback((image: number, name: string) => {
    setProfileImage(image);
    setName(name);
    Promise.all([
      AsyncStorage.setItem(storageKeys.profileImage, String(image)),
      AsyncStorage.setItem(storageKeys.profileName, name),
    ]);
  }, []);

  const setProfileName = useCallback(
    async (name: string, { persist = false } = {}) => {
      setName(name);
      if (persist) {
        await AsyncStorage.setItem(storageKeys.profileName, name);
      }
    },
    [],
  );

  const value = useMemo(
    () => ({ profileImage, profileName, updateProfile, setProfileName }),
    [profileImage, profileName, updateProfile, setProfileName],
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) {
    throw new Error('useProfile must be used inside ProfileProvider');
  }
  return value;
}
