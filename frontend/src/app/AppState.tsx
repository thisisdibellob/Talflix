import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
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
  removeLegacyReactionData,
  saveNumberList,
  storageKeys,
} from '../services/storage/preferences';
import {
  setLike as requestLikeState,
  setZzim as requestZzimState,
  type SimpleMapInfo,
} from '../services/content/contentService';
import { synchronizeMemberMaps } from '../services/download/memberMapSync';
import type { DownloadedMap } from '../services/download/localMapService';
import * as memberService from '../services/member/memberService';
import type { Member } from '../services/member/memberService';
import {
  signInWithGoogle,
  signOutFromGoogle,
} from '../services/member/googleSignInService';
import { signInWithApple } from '../services/member/appleSignInService';
import {
  clearStoredTokens,
  loadStoredTokens,
  saveStoredTokens,
  subscribeToAuthCleared,
} from '../services/member/authStorage';

type AppStateValue = {
  ready: boolean;
  favorites: SimpleMapInfo[];
  likes: SimpleMapInfo[];
  downloads: DownloadedMap[];
  /** Max distinct maps kept on device; null when unknown (older server). */
  downloadLimit: number | null;
  userLikes: number[];
  profileImage: number;
  profileName: string;
  member: Member | null;
  isAuthenticated: boolean;
  setFavorite: (map: SimpleMapInfo, active: boolean) => void;
  setLike: (map: SimpleMapInfo, active: boolean) => void;
  syncMapReactionState: (
    map: SimpleMapInfo,
    isLike: boolean,
    isFavorite: boolean,
  ) => void;
  refreshMapReactions: () => Promise<void>;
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
  appleLogin: () => Promise<void>;
  ensureAuthentication: () => Promise<boolean>;
  loadMember: () => Promise<void>;
  logout: () => Promise<void>;
  withdraw: () => Promise<void>;
};

type PendingReaction = {
  type: 'like' | 'favorite';
  map: SimpleMapInfo;
  desiredActive: boolean;
  confirmedActive: boolean;
  notBefore: number;
  timer?: ReturnType<typeof setTimeout>;
  wake?: () => void;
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
  const [favorites, setFavorites] = useState<SimpleMapInfo[]>([]);
  const [likes, setLikes] = useState<SimpleMapInfo[]>([]);
  const [downloads, setDownloads] = useState<DownloadedMap[]>([]);
  const [downloadLimit, setDownloadLimit] = useState<number | null>(null);
  const [userLikes, setUserLikes] = useState<number[]>(emptyUserLikes);
  const [profileImage, setProfileImage] = useState(0);
  const [profileName, setProfileName] = useState('유저1730501');
  const [member, setMember] = useState<Member | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const pendingReactions = useRef(new Map<string, PendingReaction>());
  const confirmedLikeUuids = useRef(new Set<string>());
  const confirmedFavoriteUuids = useRef(new Set<string>());
  const confirmedStateRevision = useRef(0);

  const authRevision = useRef(0);
  const memberMapsRequest = useRef<Promise<void> | null>(null);

  const refreshMapReactions = useCallback((): Promise<void> => {
    if (memberMapsRequest.current) return memberMapsRequest.current;
    const session = authRevision.current;
    const isCurrent = () => session === authRevision.current;
    const request = (async () => {
      let maps: NonNullable<Awaited<ReturnType<typeof synchronizeMemberMaps>>>;
      let revisionAtStart: number;
      do {
        revisionAtStart = confirmedStateRevision.current;
        const result = await synchronizeMemberMaps(isCurrent);
        if (!result || !isCurrent()) return;
        maps = result;
      } while (revisionAtStart !== confirmedStateRevision.current);

      setDownloads(maps.downloads);
      setDownloadLimit(
        Number.isInteger(maps.maxStorageCount) && maps.maxStorageCount! > 0 ? maps.maxStorageCount! : null,
      );
      confirmedLikeUuids.current = new Set(maps.likeMaps.map(map => map.uuid));
      confirmedFavoriteUuids.current = new Set(
        maps.zzimMaps.map(map => map.uuid),
      );
      pendingReactions.current.forEach(pending => {
        const confirmedUuids = pending.type === 'like'
          ? confirmedLikeUuids.current
          : confirmedFavoriteUuids.current;
        pending.confirmedActive = confirmedUuids.has(pending.map.uuid);
      });
      setLikes(previous => {
        const pendingMaps = new Map(previous.map(map => [map.uuid, map]));
        const merged = [...maps.likeMaps];
        pendingReactions.current.forEach(({ desiredActive: active }, key) => {
          if (!key.startsWith('like:')) {
            return;
          }
          const uuid = key.slice('like:'.length);
          const index = merged.findIndex(map => map.uuid === uuid);
          if (!active && index >= 0) {
            merged.splice(index, 1);
          } else if (active && index < 0) {
            const pendingMap = pendingMaps.get(uuid);
            if (pendingMap) {
              merged.push(pendingMap);
            }
          }
        });
        return merged;
      });
      setFavorites(previous => {
        const pendingMaps = new Map(previous.map(map => [map.uuid, map]));
        const merged = [...maps.zzimMaps];
        pendingReactions.current.forEach(({ desiredActive: active }, key) => {
          if (!key.startsWith('favorite:')) {
            return;
          }
          const uuid = key.slice('favorite:'.length);
          const index = merged.findIndex(map => map.uuid === uuid);
          if (!active && index >= 0) {
            merged.splice(index, 1);
          } else if (active && index < 0) {
            const pendingMap = pendingMaps.get(uuid);
            if (pendingMap) {
              merged.push(pendingMap);
            }
          }
        });
        return merged;
      });
    })().finally(() => {
      if (memberMapsRequest.current === request) memberMapsRequest.current = null;
    });
    memberMapsRequest.current = request;
    return request;
  }, []);

  const syncMapReactionState = useCallback(
    (map: SimpleMapInfo, isLike: boolean, isFavorite: boolean) => {
      confirmedStateRevision.current += 1;

      const syncReaction = (
        type: 'like' | 'favorite',
        active: boolean,
      ) => {
        if (pendingReactions.current.has(`${type}:${map.uuid}`)) {
          return;
        }

        const confirmedUuids = type === 'like'
          ? confirmedLikeUuids.current
          : confirmedFavoriteUuids.current;
        const setter = type === 'like' ? setLikes : setFavorites;

        if (active) {
          confirmedUuids.add(map.uuid);
        } else {
          confirmedUuids.delete(map.uuid);
        }
        setter(previous => {
          const withoutMap = previous.filter(item => item.uuid !== map.uuid);
          return active ? [...withoutMap, map] : withoutMap;
        });
      };

      syncReaction('like', isLike);
      syncReaction('favorite', isFavorite);
    },
    [],
  );

  const saveAuth = useCallback(async (result: memberService.AuthResult) => {
    authRevision.current += 1;
    memberMapsRequest.current = null;
    setIsAuthenticated(true);
    setMember(result.member);
    setProfileName(result.member.name);
    await saveStoredTokens(result);
    await AsyncStorage.setItem(storageKeys.profileName, result.member.name);
    try {
      await refreshMapReactions();
    } catch {
      setFavorites([]);
      setLikes([]);
      setDownloads([]);
      setDownloadLimit(null);
      confirmedLikeUuids.current.clear();
      confirmedFavoriteUuids.current.clear();
    }
  }, [refreshMapReactions]);

  const clearAuth = useCallback(async () => {
    authRevision.current += 1;
    memberMapsRequest.current = null;
    setIsAuthenticated(false);
    setMember(null);
    setFavorites([]);
    setLikes([]);
    setDownloads([]);
    setDownloadLimit(null);
    pendingReactions.current.forEach(pending => {
      if (pending.timer) {
        clearTimeout(pending.timer);
      }
      pending.wake?.();
    });
    pendingReactions.current.clear();
    confirmedLikeUuids.current.clear();
    confirmedFavoriteUuids.current.clear();
    confirmedStateRevision.current += 1;
    await clearStoredTokens();
  }, []);

  useEffect(
    () =>
      subscribeToAuthCleared(() => {
        authRevision.current += 1;
        memberMapsRequest.current = null;
        setIsAuthenticated(false);
        setMember(null);
        setFavorites([]);
        setLikes([]);
        setDownloads([]);
        setDownloadLimit(null);
        pendingReactions.current.forEach(pending => {
          if (pending.timer) {
            clearTimeout(pending.timer);
          }
          pending.wake?.();
        });
        pendingReactions.current.clear();
        confirmedLikeUuids.current.clear();
        confirmedFavoriteUuids.current.clear();
        confirmedStateRevision.current += 1;
      }),
    [],
  );

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        await removeLegacyReactionData();
        const [
          savedUserLikes,
          savedImage,
          savedName,
          savedTokens,
        ] = await Promise.all([
          loadNumberList(storageKeys.userLikes),
          AsyncStorage.getItem(storageKeys.profileImage),
          AsyncStorage.getItem(storageKeys.profileName),
          loadStoredTokens(),
        ]);

        if (!mounted) {
          return;
        }

        setUserLikes(
          savedUserLikes.length === 12 ? savedUserLikes : emptyUserLikes(),
        );
        setProfileImage(Number(savedImage ?? 0));
        setProfileName(savedName || '유저1730501');
        if (savedTokens && !isExpired(savedTokens.refreshTokenExpiresAt)) {
          setIsAuthenticated(true);
          try {
            await refreshMapReactions();
          } catch {
            setFavorites([]);
            setLikes([]);
            setDownloads([]);
            setDownloadLimit(null);
          }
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
  }, [clearAuth, refreshMapReactions]);

  const runReactionQueue = useCallback(
    async (key: string, pending: PendingReaction) => {
      while (pendingReactions.current.get(key) === pending) {
        const delay = Math.max(0, pending.notBefore - Date.now());
        if (delay > 0) {
          await new Promise<void>(resolve => {
            let finished = false;
            const wake = () => {
              if (finished) {
                return;
              }
              finished = true;
              pending.timer = undefined;
              pending.wake = undefined;
              resolve();
            };

            pending.wake = wake;
            pending.timer = setTimeout(wake, delay);
          });
        }

        if (pendingReactions.current.get(key) !== pending) {
          return;
        }

        const requestedActive = pending.desiredActive;
        const request = pending.type === 'like'
          ? requestLikeState(pending.map.uuid, requestedActive)
          : requestZzimState(pending.map.uuid, requestedActive);

        try {
          const response = await request;
          if (pendingReactions.current.get(key) !== pending) {
            return;
          }

          pending.confirmedActive = response.active;
          confirmedStateRevision.current += 1;
          const confirmedUuids = pending.type === 'like'
            ? confirmedLikeUuids.current
            : confirmedFavoriteUuids.current;
          if (response.active) {
            confirmedUuids.add(pending.map.uuid);
          } else {
            confirmedUuids.delete(pending.map.uuid);
          }

          if (response.active !== pending.desiredActive) {
            continue;
          }

          pendingReactions.current.delete(key);
          const setter = pending.type === 'like' ? setLikes : setFavorites;
          setter(previous => {
            const withoutMap = previous.filter(
              item => item.uuid !== pending.map.uuid,
            );
            return response.active
              ? [...withoutMap, pending.map]
              : withoutMap;
          });
          return;
        } catch {
          if (pendingReactions.current.get(key) !== pending) {
            return;
          }

          pendingReactions.current.delete(key);
          const setter = pending.type === 'like' ? setLikes : setFavorites;
          setter(previous => {
            const withoutMap = previous.filter(
              item => item.uuid !== pending.map.uuid,
            );
            return pending.confirmedActive
              ? [...withoutMap, pending.map]
              : withoutMap;
          });
          await refreshMapReactions().catch(() => undefined);
          Alert.alert(
            '변경 실패',
            `${pending.type === 'like' ? '좋아요' : '찜'} 상태를 변경하지 못했습니다.`,
          );
          return;
        }
      }
    },
    [refreshMapReactions],
  );

  const scheduleReaction = useCallback(
    (type: 'like' | 'favorite', map: SimpleMapInfo, active: boolean) => {
      const setter = type === 'like' ? setLikes : setFavorites;
      setter(previous => {
        const withoutMap = previous.filter(item => item.uuid !== map.uuid);
        return active ? [...withoutMap, map] : withoutMap;
      });

      const key = `${type}:${map.uuid}`;
      const existing = pendingReactions.current.get(key);
      if (existing) {
        existing.map = map;
        existing.desiredActive = active;
        existing.notBefore = Date.now() + 500;
        if (existing.timer) {
          clearTimeout(existing.timer);
          existing.wake?.();
        }
        return;
      }

      const pending: PendingReaction = {
        type,
        map,
        desiredActive: active,
        confirmedActive: (
          type === 'like'
            ? confirmedLikeUuids.current
            : confirmedFavoriteUuids.current
        ).has(map.uuid),
        notBefore: Date.now() + 500,
      };
      pendingReactions.current.set(key, pending);
      runReactionQueue(key, pending).catch(() => undefined);
    },
    [runReactionQueue],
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
    const [loadedMember] = await Promise.all([
      memberService.getMe(),
      refreshMapReactions(),
    ]);
    setMember(loadedMember);
    setProfileName(loadedMember.name);
  }, [refreshMapReactions]);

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
      downloads,
      downloadLimit,
      userLikes,
      profileImage,
      profileName,
      member,
      isAuthenticated,
      setFavorite: (map, active) => scheduleReaction('favorite', map, active),
      setLike: (map, active) => scheduleReaction('like', map, active),
      syncMapReactionState,
      refreshMapReactions,
      recordDownloadPreference,
      updateProfile,
      signup,
      resendSignupVerification,
      login,
      googleLogin,
      appleLogin,
      ensureAuthentication,
      loadMember,
      logout,
      withdraw,
    }),
    [
      favorites,
      ensureAuthentication,
      likes,
      downloads,
      downloadLimit,
      login,
      googleLogin,
      appleLogin,
      loadMember,
      logout,
      member,
      isAuthenticated,
      profileImage,
      profileName,
      ready,
      recordDownloadPreference,
      scheduleReaction,
      syncMapReactionState,
      refreshMapReactions,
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
