import { NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

export type LocalMapFile = {
  uri: string;
  fileName: string;
  uuid: string;
  size: number;
  modifiedAt: number;
};

export type DownloadedMap = LocalMapFile & { title: string; thumbnailUrl?: string };

/** The server caps distinct map uuids, so duplicates like "uuid (1)" use one slot. */
export function usedStorageSlots(maps: Pick<LocalMapFile, 'uuid'>[]): number {
  return new Set(maps.map(map => map.uuid)).size;
}

type MapFilesModule = {
  hasFolderAccess(): Promise<boolean>;
  requestFolderAccess(): Promise<void>;
  listMapFiles(): Promise<Omit<LocalMapFile, 'uuid'>[]>;
  deleteMapFile(
    uri: string,
    size: number,
    modifiedAt: number,
  ): Promise<boolean>;
  openMapFile(uri: string): Promise<void>;
};

function androidFiles(): MapFilesModule {
  const module = NativeModules.TalflixMapFiles as MapFilesModule | undefined;
  if (!module) {
    throw new Error(
      '파일 관리 모듈을 불러오지 못했습니다. 앱을 다시 빌드해 주세요.',
    );
  }
  return module;
}

export function mapUuidFromFileName(fileName: string): string | null {
  if (
    !/\.mcworld$/i.test(fileName) ||
    /[/\\]/.test(fileName) ||
    fileName.includes(String.fromCharCode(0))
  ) {
    return null;
  }
  // iOS preserves repeated downloads as "uuid (1).mcworld".
  const uuid = fileName.slice(0, -8).replace(/ \(\d+\)$/, '');
  return uuid && uuid !== '.' && uuid !== '..' ? uuid : null;
}

export async function hasMapFolderAccess(): Promise<boolean> {
  return Platform.OS !== 'android' || androidFiles().hasFolderAccess();
}

/** Opens the Android folder picker. Rejects with code FOLDER_ACCESS_CANCELLED when dismissed. */
export async function requestMapFolderAccess(): Promise<void> {
  if (Platform.OS === 'android') {
    await androidFiles().requestFolderAccess();
  }
}

export async function listLocalMapFiles(): Promise<LocalMapFile[]> {
  let entries: Omit<LocalMapFile, 'uuid'>[];
  if (Platform.OS === 'android') {
    entries = await androidFiles().listMapFiles();
  } else {
    const directory = ReactNativeBlobUtil.fs.dirs.DocumentDir;
    const files = await ReactNativeBlobUtil.fs.lstat(directory);
    entries = files
      .filter(file => file.type === 'file')
      .map(file => ({
        uri: `${directory}/${file.filename}`,
        fileName: file.filename,
        size: Number(file.size),
        modifiedAt: Number(file.lastModified),
      }));
  }
  return entries
    .flatMap(file => {
      const uuid = mapUuidFromFileName(file.fileName);
      return uuid && file.size > 0 ? [{ ...file, uuid }] : [];
    })
    .sort(
      (a, b) =>
        b.modifiedAt - a.modifiedAt || a.fileName.localeCompare(b.fileName),
    );
}

/** 기기에 있는 해당 맵의 가장 최근 파일. 폴더 접근 권한이 없거나 파일이 없으면 null. */
export async function findLocalMapFile(
  uuid: string,
): Promise<LocalMapFile | null> {
  if (!(await hasMapFolderAccess())) return null;
  const files = await listLocalMapFiles();
  return files.find(file => file.uuid === uuid) ?? null;
}

export function sameLocalFile(a: LocalMapFile, b: LocalMapFile): boolean {
  return (
    a.uri === b.uri &&
    a.fileName === b.fileName &&
    a.size === b.size &&
    a.modifiedAt === b.modifiedAt
  );
}

/** Resolves true only when this call removed the file (false if it changed or was already gone). */
export async function deleteLocalMapFile(file: LocalMapFile): Promise<boolean> {
  if (Platform.OS === 'android') {
    return androidFiles().deleteMapFile(file.uri, file.size, file.modifiedAt);
  }
  const expectedPath = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${file.fileName}`;
  if (!mapUuidFromFileName(file.fileName) || file.uri !== expectedPath) {
    throw new Error('다운로드 폴더 밖의 파일은 삭제할 수 없습니다.');
  }
  if (!(await ReactNativeBlobUtil.fs.exists(file.uri))) {
    return false;
  }
  const current = await ReactNativeBlobUtil.fs.stat(file.uri);
  if (
    current.type === 'file' &&
    Number(current.size) === file.size &&
    Number(current.lastModified) === file.modifiedAt
  ) {
    await ReactNativeBlobUtil.fs.unlink(file.uri);
    return true;
  }
  return false;
}

export async function openLocalMapFile(file: LocalMapFile): Promise<void> {
  if (Platform.OS === 'android') {
    await androidFiles().openMapFile(file.uri);
    return;
  }
  const existing = (await listLocalMapFiles()).find(item =>
    sameLocalFile(item, file),
  );
  if (!existing) {
    throw new Error(
      '파일이 삭제되었거나 변경되었습니다. 목록을 새로고침해 주세요.',
    );
  }
  await Share.share({ url: `file://${existing.uri}` });
}
