import { apiRequest } from '../src/services/api/apiClient';
import { synchronizeMemberMaps } from '../src/services/download/memberMapSync';
import {
  deleteLocalMapFile,
  listLocalMapFiles,
  type LocalMapFile,
} from '../src/services/download/localMapService';

jest.mock('../src/services/api/apiClient', () => ({ apiRequest: jest.fn() }));
jest.mock('../src/services/download/downloadService', () => ({
  downloadFile: jest.fn(),
}));
jest.mock('../src/services/download/localMapService', () => ({
  ...jest.requireActual('../src/services/download/localMapService'),
  listLocalMapFiles: jest.fn(),
  deleteLocalMapFile: jest.fn(),
}));
jest.mock('react-native-blob-util', () => ({ default: {} }));

const api = jest.mocked(apiRequest);
const list = jest.mocked(listLocalMapFiles);
const remove = jest.mocked(deleteLocalMapFile);
const file = (code: string, name = `${code}.mcworld`): LocalMapFile => ({
  code,
  fileName: name,
  uri: `/documents/${name}`,
  size: 100,
  modifiedAt: 1000,
});
const first = file('Code001');
const second = file('Code002');
const response = (
  titles: Record<string, string>,
  thumbnails: Record<string, string> = {},
) => ({
  likeMaps: [],
  zzimMaps: [],
  downloadedMaps: Object.entries(titles).map(([code, title]) => ({
    code,
    title,
    thumbnailUrl: thumbnails[code] ?? null,
  })),
});

describe('member map file synchronization', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    list.mockResolvedValue([first, second]);
    remove.mockResolvedValue(true);
    api.mockResolvedValue(response({ Code001: '첫 번째 맵' }));
  });

  it('posts all local codes and maps retained files to server titles', async () => {
    const result = await synchronizeMemberMaps(() => true);
    expect(api).toHaveBeenCalledWith(
      '/api/escape-map/my',
      {
        method: 'POST',
        body: JSON.stringify({ codes: ['Code001', 'Code002'] }),
      },
      { authenticated: true },
    );
    expect(result?.downloads).toEqual([{ ...first, title: '첫 번째 맵' }]);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(second);
  });

  it('attaches server thumbnails to downloaded maps when provided', async () => {
    api.mockResolvedValue(
      response(
        { Code001: '첫 번째 맵', Code002: '두 번째 맵' },
        { Code001: 'https://cdn/thumb1.jpg' },
      ),
    );
    const result = await synchronizeMemberMaps(() => true);
    expect(result?.downloads).toEqual([
      { ...first, title: '첫 번째 맵', thumbnailUrl: 'https://cdn/thumb1.jpg' },
      { ...second, title: '두 번째 맵' },
    ]);
    expect(result?.downloads[1]).not.toHaveProperty('thumbnailUrl');
  });

  it('sends each map code once while retaining matching duplicate files', async () => {
    const duplicate = file('Code001', 'Code001 (1).mcworld');
    list.mockResolvedValue([first, duplicate]);
    const result = await synchronizeMemberMaps(() => true);
    expect(JSON.parse(api.mock.calls[0][1]!.body as string)).toEqual({
      codes: ['Code001'],
    });
    expect(result?.downloads).toHaveLength(2);
    expect(remove).not.toHaveBeenCalled();
  });

  it('sends an empty array when the folder has no maps', async () => {
    list.mockResolvedValue([]);
    await synchronizeMemberMaps(() => true);
    expect(JSON.parse(api.mock.calls[0][1]!.body as string)).toEqual({
      codes: [],
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('removes all snapshot maps when a valid response explicitly retains none', async () => {
    api.mockResolvedValue(response({}));
    expect((await synchronizeMemberMaps(() => true))?.downloads).toEqual([]);
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it.each([
    null,
    { likeMaps: [], zzimMaps: [] },
    { likeMaps: [], zzimMaps: [], downloadedMaps: null },
    { likeMaps: [], zzimMaps: [], downloadedMaps: {} },
    {
      likeMaps: [],
      zzimMaps: [],
      downloadedMaps: [{ code: 'Code001', title: 123, thumbnailUrl: null }],
    },
    {
      likeMaps: [],
      zzimMaps: [],
      downloadedMaps: [{ code: 'Code001', title: ' ', thumbnailUrl: null }],
    },
    {
      likeMaps: [],
      zzimMaps: [],
      downloadedMaps: [{ title: '첫 번째 맵', thumbnailUrl: null }],
    },
    { likeMaps: null, zzimMaps: [], downloadedMaps: [] },
  ])('does not delete anything on malformed response %j', async value => {
    api.mockResolvedValue(value);
    await expect(synchronizeMemberMaps(() => true)).rejects.toThrow();
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not delete on API failure', async () => {
    api.mockRejectedValue(new Error('Network failure'));
    await expect(synchronizeMemberMaps(() => true)).rejects.toThrow(
      'Network failure',
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it('does not send a request or delete files when folder access fails', async () => {
    list.mockRejectedValue(new Error('Permission denied'));
    await expect(synchronizeMemberMaps(() => true)).rejects.toThrow(
      'Permission denied',
    );
    expect(api).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('ignores files added or changed while the request was in flight', async () => {
    list
      .mockResolvedValueOnce([first, second])
      .mockResolvedValueOnce([
        first,
        { ...second, modifiedAt: 2000 },
        file('Code003'),
      ]);
    await synchronizeMemberMaps(() => true);
    expect(remove).not.toHaveBeenCalled();
  });

  it('ignores stale responses after logout or account change', async () => {
    let current = true;
    api.mockImplementation(async () => {
      current = false;
      return response({});
    });
    expect(await synchronizeMemberMaps(() => current)).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  it('stops deleting if authentication changes during cleanup', async () => {
    let current = true;
    api.mockResolvedValue(response({}));
    remove.mockImplementation(async () => {
      current = false;
      return true;
    });
    expect(await synchronizeMemberMaps(() => current)).toBeNull();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('surfaces a deletion failure so the user can retry', async () => {
    remove.mockRejectedValue(new Error('Delete failed'));
    await expect(synchronizeMemberMaps(() => true)).rejects.toThrow(
      'Delete failed',
    );
  });
});
