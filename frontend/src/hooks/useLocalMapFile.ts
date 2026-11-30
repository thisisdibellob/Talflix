import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  findLocalMapFile,
  hasMapFolderAccess,
  type LocalMapFile,
} from '../services/download/localMapService';

/**
 * 기기에 받아 둔 맵 파일. 없거나 확인할 수 없으면 null.
 * 화면에 들어오거나 앱으로 돌아올 때 다시 확인하며, 파일을 지우거나 서버에 요청하지 않는다.
 */
export function useLocalMapFile(uuid: string) {
  const [file, setFile] = useState<LocalMapFile | null>(null);
  const [folderAccess, setFolderAccess] = useState(true);
  const [checked, setChecked] = useState(false);
  const latestCheck = useRef(0);

  const check = useCallback(async () => {
    latestCheck.current += 1;
    const current = latestCheck.current;
    // 폴더를 읽지 못하면 다운로드 버튼을 그대로 쓸 수 있게 둔다.
    const [found, access] = await Promise.all([
      findLocalMapFile(uuid).catch(() => null),
      hasMapFolderAccess().catch(() => true),
    ]);
    if (current === latestCheck.current) {
      setFile(found);
      setFolderAccess(access);
      setChecked(true);
    }
    return found;
  }, [uuid]);

  useFocusEffect(
    useCallback(() => {
      check();
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'active') check();
      });
      return () => subscription.remove();
    }, [check]),
  );

  return { file, folderAccess, checked, check };
}
