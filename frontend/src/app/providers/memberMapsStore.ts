import {
  setLike as requestLikeState,
  setZzim as requestZzimState,
} from '../../services/content/contentService';
import type { DownloadedMap } from '../../services/download/localMapService';
import { synchronizeMemberMaps } from '../../services/member-map/memberMapSync';
import type { SimpleMapInfo } from '../../types/content';

export type ReactionType = 'like' | 'favorite';

export type MemberMapsState = {
  favorites: SimpleMapInfo[];
  likes: SimpleMapInfo[];
  downloads: DownloadedMap[];
  /** 기기에 보관할 수 있는 맵 수. 서버가 알려 주지 않으면(구버전) null. */
  downloadLimit: number | null;
};

type PendingReaction = {
  type: ReactionType;
  map: SimpleMapInfo;
  desiredActive: boolean;
  confirmedActive: boolean;
  notBefore: number;
  timer?: ReturnType<typeof setTimeout>;
  wake?: () => void;
};

type Options = {
  /** 서버 반영에 실패해 화면을 되돌린 뒤 호출된다. */
  onReactionError?: (type: ReactionType) => void;
};

const REACTION_DEBOUNCE_MS = 500;
const listKeys = { like: 'likes', favorite: 'favorites' } as const;
const emptyState: MemberMapsState = {
  favorites: [],
  likes: [],
  downloads: [],
  downloadLimit: null,
};

function withMap(list: SimpleMapInfo[], map: SimpleMapInfo, active: boolean) {
  const withoutMap = list.filter(item => item.uuid !== map.uuid);
  return active ? [...withoutMap, map] : withoutMap;
}

/**
 * 찜/좋아요/다운로드 목록의 단일 출처.
 *
 * 찜·좋아요는 화면에 먼저 반영하고(낙관적 업데이트), 연타는 맵별로
 * 500ms 디바운스해 마지막 상태만 서버에 보낸다. 서버가 확인한 상태는
 * 따로 기억해 두었다가 요청이 실패하면 그 상태로 되돌린다.
 */
export class MemberMapsStore {
  private state = emptyState;
  private listeners = new Set<() => void>();
  private pending = new Map<string, PendingReaction>();
  private confirmed = {
    like: new Set<string>(),
    favorite: new Set<string>(),
  };
  /** 서버 확인 상태가 바뀔 때마다 증가. 진행 중인 동기화 결과가 낡았는지 판별한다. */
  private confirmedRevision = 0;
  /** 로그인/로그아웃마다 증가. 이전 세션의 응답을 버리는 데 쓴다. */
  private session = 0;
  private refreshRequest: Promise<void> | null = null;

  constructor(private readonly options: Options = {}) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.state;

  private setState(patch: Partial<MemberMapsState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(listener => listener());
  }

  private setInList(type: ReactionType, map: SimpleMapInfo, active: boolean) {
    const key = listKeys[type];
    this.setState({ [key]: withMap(this.state[key], map, active) });
  }

  private setConfirmed(type: ReactionType, uuid: string, active: boolean) {
    if (active) {
      this.confirmed[type].add(uuid);
    } else {
      this.confirmed[type].delete(uuid);
    }
  }

  /** 새 로그인 세션 시작: 이전 세션의 동기화 요청과 연결을 끊는다. */
  beginSession() {
    this.session += 1;
    this.refreshRequest = null;
  }

  /** 동기화에 실패했을 때 목록만 비운다. */
  clearMaps() {
    this.confirmed.like.clear();
    this.confirmed.favorite.clear();
    this.setState(emptyState);
  }

  /** 로그아웃: 목록과 대기 중인 요청을 모두 버린다. */
  reset() {
    this.beginSession();
    this.pending.forEach(pending => {
      if (pending.timer) {
        clearTimeout(pending.timer);
      }
      pending.wake?.();
    });
    this.pending.clear();
    this.confirmedRevision += 1;
    this.clearMaps();
  }

  /** 서버 목록과 기기의 맵 파일을 동기화한다. 동시 호출은 하나로 합쳐진다. */
  refresh = (): Promise<void> => {
    if (this.refreshRequest) {
      return this.refreshRequest;
    }
    const session = this.session;
    const isCurrent = () => session === this.session;

    const request = (async () => {
      let maps: NonNullable<Awaited<ReturnType<typeof synchronizeMemberMaps>>>;
      let revisionAtStart: number;
      // 동기화 도중 찜/좋아요가 확정되면 받은 목록이 낡았으므로 다시 받는다.
      do {
        revisionAtStart = this.confirmedRevision;
        const result = await synchronizeMemberMaps(isCurrent);
        if (!result || !isCurrent()) {
          return;
        }
        maps = result;
      } while (revisionAtStart !== this.confirmedRevision);

      this.confirmed.like = new Set(maps.likeMaps.map(map => map.uuid));
      this.confirmed.favorite = new Set(maps.zzimMaps.map(map => map.uuid));
      this.pending.forEach(pending => {
        pending.confirmedActive = this.confirmed[pending.type].has(
          pending.map.uuid,
        );
      });
      this.setState({
        downloads: maps.downloads,
        downloadLimit:
          Number.isInteger(maps.maxStorageCount) && maps.maxStorageCount! > 0
            ? maps.maxStorageCount!
            : null,
        likes: this.mergePending('like', maps.likeMaps),
        favorites: this.mergePending('favorite', maps.zzimMaps),
      });
    })().finally(() => {
      if (this.refreshRequest === request) {
        this.refreshRequest = null;
      }
    });

    this.refreshRequest = request;
    return request;
  };

  /** 서버 목록 위에, 아직 서버에 반영되지 않은 사용자의 선택을 덮어쓴다. */
  private mergePending(type: ReactionType, serverMaps: SimpleMapInfo[]) {
    const shownMaps = new Map(
      this.state[listKeys[type]].map(map => [map.uuid, map]),
    );
    const merged = [...serverMaps];
    this.pending.forEach(pending => {
      if (pending.type !== type) {
        return;
      }
      const uuid = pending.map.uuid;
      const index = merged.findIndex(map => map.uuid === uuid);
      if (!pending.desiredActive && index >= 0) {
        merged.splice(index, 1);
      } else if (pending.desiredActive && index < 0) {
        const shownMap = shownMaps.get(uuid);
        if (shownMap) {
          merged.push(shownMap);
        }
      }
    });
    return merged;
  }

  /** 상세 응답처럼 서버가 직접 알려 준 상태를 반영한다. 대기 중인 선택은 건드리지 않는다. */
  syncConfirmed = (
    map: SimpleMapInfo,
    isLike: boolean,
    isFavorite: boolean,
  ) => {
    this.confirmedRevision += 1;
    const sync = (type: ReactionType, active: boolean) => {
      if (this.pending.has(`${type}:${map.uuid}`)) {
        return;
      }
      this.setConfirmed(type, map.uuid, active);
      this.setInList(type, map, active);
    };
    sync('like', isLike);
    sync('favorite', isFavorite);
  };

  setReaction = (type: ReactionType, map: SimpleMapInfo, active: boolean) => {
    this.setInList(type, map, active);

    const key = `${type}:${map.uuid}`;
    const existing = this.pending.get(key);
    if (existing) {
      existing.map = map;
      existing.desiredActive = active;
      existing.notBefore = Date.now() + REACTION_DEBOUNCE_MS;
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
      confirmedActive: this.confirmed[type].has(map.uuid),
      notBefore: Date.now() + REACTION_DEBOUNCE_MS,
    };
    this.pending.set(key, pending);
    this.runQueue(key, pending).catch(() => undefined);
  };

  private waitUntilDue(pending: PendingReaction) {
    const delay = Math.max(0, pending.notBefore - Date.now());
    if (delay === 0) {
      return Promise.resolve();
    }
    return new Promise<void>(resolve => {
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

  private async runQueue(key: string, pending: PendingReaction) {
    const isActive = () => this.pending.get(key) === pending;

    while (isActive()) {
      await this.waitUntilDue(pending);
      if (!isActive()) {
        return;
      }

      const request =
        pending.type === 'like'
          ? requestLikeState(pending.map.uuid, pending.desiredActive)
          : requestZzimState(pending.map.uuid, pending.desiredActive);

      try {
        const response = await request;
        if (!isActive()) {
          return;
        }

        pending.confirmedActive = response.active;
        this.confirmedRevision += 1;
        this.setConfirmed(pending.type, pending.map.uuid, response.active);

        // 요청하는 사이 사용자가 다시 눌렀으면 최신 선택으로 한 번 더 보낸다.
        if (response.active !== pending.desiredActive) {
          continue;
        }

        this.pending.delete(key);
        this.setInList(pending.type, pending.map, response.active);
        return;
      } catch {
        if (!isActive()) {
          return;
        }

        this.pending.delete(key);
        this.setInList(pending.type, pending.map, pending.confirmedActive);
        await this.refresh().catch(() => undefined);
        this.options.onReactionError?.(pending.type);
        return;
      }
    }
  }
}
