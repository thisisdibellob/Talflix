import { MemberMapsStore } from '../src/app/providers/memberMapsStore';
import { setLike, setZzim } from '../src/services/content/contentService';
import { synchronizeMemberMaps } from '../src/services/member-map/memberMapSync';

jest.mock('../src/services/content/contentService', () => ({
  setLike: jest.fn(),
  setZzim: jest.fn(),
}));
jest.mock('../src/services/member-map/memberMapSync', () => ({
  synchronizeMemberMaps: jest.fn(),
}));

const like = jest.mocked(setLike);
const zzim = jest.mocked(setZzim);
const synchronize = jest.mocked(synchronizeMemberMaps);

const map = (uuid: string) => ({ uuid, title: `맵 ${uuid}`, thumbnailUrl: '' });
const first = map('a');
const second = map('b');
const serverMaps = (likeMaps = [first], zzimMaps = [second]) => ({
  likeMaps,
  zzimMaps,
  downloadedMaps: [],
  downloads: [],
});

/** 디바운스 타이머와 그 뒤에 이어지는 비동기 처리를 모두 끝낸다. */
const settle = () => jest.advanceTimersByTimeAsync(500);

describe('MemberMapsStore', () => {
  let onReactionError: jest.Mock;
  let store: MemberMapsStore;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.resetAllMocks();
    onReactionError = jest.fn();
    store = new MemberMapsStore({ onReactionError });
    synchronize.mockResolvedValue(serverMaps());
    like.mockImplementation(async (_uuid, active) => ({ active, count: 1 }));
    zzim.mockImplementation(async (_uuid, active) => ({ active, count: 1 }));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('loads the server lists and notifies subscribers', async () => {
    const listener = jest.fn();
    store.subscribe(listener);

    await store.refresh();

    expect(store.getSnapshot().likes).toEqual([first]);
    expect(store.getSnapshot().favorites).toEqual([second]);
    expect(listener).toHaveBeenCalled();
  });

  it('keeps the server storage limit only when it is a positive integer', async () => {
    synchronize.mockResolvedValue({ ...serverMaps(), maxStorageCount: 30 });
    await store.refresh();
    expect(store.getSnapshot().downloadLimit).toBe(30);

    synchronize.mockResolvedValue({ ...serverMaps(), maxStorageCount: 0 });
    await store.refresh();
    expect(store.getSnapshot().downloadLimit).toBeNull();

    synchronize.mockResolvedValue(serverMaps());
    await store.refresh();
    expect(store.getSnapshot().downloadLimit).toBeNull();
  });

  it('shares one synchronization between concurrent refreshes', async () => {
    await Promise.all([store.refresh(), store.refresh()]);

    expect(synchronize).toHaveBeenCalledTimes(1);
  });

  it('shows a reaction immediately and sends it after the debounce', async () => {
    store.setReaction('like', first, true);

    expect(store.getSnapshot().likes).toEqual([first]);
    expect(like).not.toHaveBeenCalled();

    await settle();

    expect(like).toHaveBeenCalledTimes(1);
    expect(like).toHaveBeenCalledWith('a', true);
    expect(store.getSnapshot().likes).toEqual([first]);
  });

  it('sends only the final state when toggled repeatedly', async () => {
    store.setReaction('favorite', first, true);
    store.setReaction('favorite', first, false);
    store.setReaction('favorite', first, true);

    await settle();

    expect(zzim).toHaveBeenCalledTimes(1);
    expect(zzim).toHaveBeenCalledWith('a', true);
    expect(like).not.toHaveBeenCalled();
  });

  it('sends again when the user toggles while a request is in flight', async () => {
    let respond!: (value: { active: boolean; count: number }) => void;
    like.mockImplementationOnce(
      () => new Promise(resolve => (respond = resolve)),
    );
    store.setReaction('like', first, true);
    await settle();

    store.setReaction('like', first, false);
    respond({ active: true, count: 1 });
    await settle();

    expect(like).toHaveBeenLastCalledWith('a', false);
    expect(store.getSnapshot().likes).toEqual([]);
  });

  it('rolls back to the confirmed state and reports when the request fails', async () => {
    await store.refresh();
    like.mockRejectedValue(new Error('Network failure'));

    store.setReaction('like', first, false);
    expect(store.getSnapshot().likes).toEqual([]);

    await settle();

    expect(store.getSnapshot().likes).toEqual([first]);
    expect(onReactionError).toHaveBeenCalledWith('like');
  });

  it('keeps an unsent reaction when a refresh returns older server data', async () => {
    store.setReaction('like', second, true);
    store.setReaction('favorite', second, false);

    await store.refresh();

    expect(store.getSnapshot().likes).toEqual([first, second]);
    expect(store.getSnapshot().favorites).toEqual([]);
  });

  it('applies state confirmed by the detail response', () => {
    store.syncConfirmed(first, true, false);

    expect(store.getSnapshot().likes).toEqual([first]);
    expect(store.getSnapshot().favorites).toEqual([]);
  });

  it('does not let a detail response override a pending reaction', () => {
    store.setReaction('like', first, true);

    store.syncConfirmed(first, false, false);

    expect(store.getSnapshot().likes).toEqual([first]);
  });

  it('drops lists and unsent reactions on reset', async () => {
    await store.refresh();
    store.setReaction('like', second, true);

    store.reset();
    await settle();

    expect(store.getSnapshot()).toEqual({
      favorites: [],
      likes: [],
      downloads: [],
      downloadLimit: null,
    });
    expect(like).not.toHaveBeenCalled();
  });

  it('ignores a synchronization that finishes after the session changed', async () => {
    let finish!: (value: ReturnType<typeof serverMaps>) => void;
    synchronize.mockImplementationOnce(
      () => new Promise(resolve => (finish = resolve)),
    );
    const refresh = store.refresh();

    store.reset();
    finish(serverMaps());
    await refresh;

    expect(store.getSnapshot().likes).toEqual([]);
  });
});
