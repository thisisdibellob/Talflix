import { NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  deleteLocalMapFile,
  findLocalMapFile,
  listLocalMapFiles,
  mapUuidFromFileName,
  openLocalMapFile,
} from '../src/services/download/localMapService';

jest.mock('react-native', () => ({
  NativeModules: {
    TalflixMapFiles: {
      hasFolderAccess: jest.fn(),
      listMapFiles: jest.fn(),
      deleteMapFile: jest.fn(),
      openMapFile: jest.fn(),
    },
  },
  Platform: { OS: 'ios' },
  Share: { share: jest.fn() },
}));
jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    fs: {
      dirs: { DocumentDir: '/documents' },
      lstat: jest.fn(),
      exists: jest.fn(),
      stat: jest.fn(),
      unlink: jest.fn(),
    },
  },
}));
const fs = jest.mocked(ReactNativeBlobUtil.fs);
const stat = (filename: string, lastModified = 1000) => ({
  filename,
  path: `/documents/${filename}`,
  size: 100,
  lastModified,
  type: 'file' as const,
});

describe('local map files', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    Platform.OS = 'ios';
    fs.lstat.mockResolvedValue([stat('Uuid001.mcworld')]);
    fs.exists.mockResolvedValue(true);
    fs.stat.mockResolvedValue(stat('Uuid001.mcworld'));
    fs.unlink.mockResolvedValue(undefined);
  });

  it.each([
    ['Uuid001.mcworld', 'Uuid001'],
    ['Uuid001 (2).mcworld', 'Uuid001'],
    ['Uuid001.MCWORLD', 'Uuid001'],
    ['map.zip', null],
    ['map.mcworld.tmp', null],
    ['../Uuid001.mcworld', null],
    ['.mcworld', null],
  ])('extracts a uuid only from a map file: %s', (name, expected) => {
    expect(mapUuidFromFileName(name)).toBe(expected);
  });

  it('lists complete map files in newest-first order', async () => {
    fs.lstat.mockResolvedValue([
      stat('Uuid001.mcworld'),
      stat('Uuid002 (1).mcworld', 2000),
      stat('other.txt'),
      stat('partial.tmp'),
      { ...stat('folder.mcworld'), type: 'directory' },
      { ...stat('empty.mcworld'), size: 0 },
    ]);
    const files = await listLocalMapFiles();
    expect(files.map(file => file.uuid)).toEqual(['Uuid002', 'Uuid001']);
    expect(files[0].uri).toBe('/documents/Uuid002 (1).mcworld');
  });

  it('finds the newest file of a map', async () => {
    fs.lstat.mockResolvedValue([
      stat('Uuid001.mcworld'),
      stat('Uuid001 (1).mcworld', 2000),
      stat('Uuid002.mcworld', 3000),
    ]);
    expect((await findLocalMapFile('Uuid001'))?.fileName).toBe(
      'Uuid001 (1).mcworld',
    );
    expect(await findLocalMapFile('Uuid003')).toBeNull();
  });

  it('finds nothing without Android folder access', async () => {
    Platform.OS = 'android';
    NativeModules.TalflixMapFiles.hasFolderAccess.mockResolvedValue(false);
    expect(await findLocalMapFile('Uuid001')).toBeNull();
    expect(NativeModules.TalflixMapFiles.listMapFiles).not.toHaveBeenCalled();
  });

  it('deletes only an unchanged file in the managed iOS folder', async () => {
    const [file] = await listLocalMapFiles();
    await expect(deleteLocalMapFile(file)).resolves.toBe(true);
    expect(fs.unlink).toHaveBeenCalledWith('/documents/Uuid001.mcworld');
  });

  it('does not delete a file replaced since it was sent to the server', async () => {
    const [file] = await listLocalMapFiles();
    fs.stat.mockResolvedValue(stat('Uuid001.mcworld', 2000));
    await expect(deleteLocalMapFile(file)).resolves.toBe(false);
    expect(fs.unlink).not.toHaveBeenCalled();
  });

  it('refuses deletion outside the managed folder', async () => {
    const [file] = await listLocalMapFiles();
    await expect(
      deleteLocalMapFile({ ...file, uri: '/elsewhere/Uuid001.mcworld' }),
    ).rejects.toThrow();
    expect(fs.unlink).not.toHaveBeenCalled();
  });

  it('hands an existing iOS map to the system share sheet without deleting it', async () => {
    const [file] = await listLocalMapFiles();
    await openLocalMapFile(file);
    expect(Share.share).toHaveBeenCalledWith({
      url: 'file:///documents/Uuid001.mcworld',
    });
    expect(fs.unlink).not.toHaveBeenCalled();
  });

  it('reports a removed file instead of attempting to open it', async () => {
    const [file] = await listLocalMapFiles();
    fs.lstat.mockResolvedValue([]);
    await expect(openLocalMapFile(file)).rejects.toThrow();
    expect(Share.share).not.toHaveBeenCalled();
  });

  it('uses the Android module for folder files and opening Minecraft', async () => {
    Platform.OS = 'android';
    NativeModules.TalflixMapFiles.listMapFiles.mockResolvedValue([
      {
        uri: 'content://map/1',
        fileName: 'Uuid001.mcworld',
        size: 100,
        modifiedAt: 1000,
      },
    ]);
    const [file] = await listLocalMapFiles();
    await openLocalMapFile(file);
    expect(NativeModules.TalflixMapFiles.openMapFile).toHaveBeenCalledWith(
      'content://map/1',
    );
    expect(fs.lstat).not.toHaveBeenCalled();
  });
});
