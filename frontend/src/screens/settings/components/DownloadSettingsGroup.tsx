import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useMemberMaps } from '../../../app/providers/MemberMapsProvider';
import { colors } from '../../../constants/theme';
import { useMemberMapRefresh } from '../../../hooks/useMemberMapRefresh';
import { SettingsGroup, SettingsRow } from './SettingsGroup';

/**
 * 저장 공간 화면 바로가기와(안드로이드) 저장 폴더 연결 상태. 로그인한 경우에만 쓴다.
 * children은 같은 그룹 맨 아래에 이어 붙는 행이다.
 */
export function DownloadSettingsGroup({
  onOpenStorage,
  children,
}: React.PropsWithChildren<{
  onOpenStorage: () => void;
}>) {
  const { isAuthenticated } = useAuth();
  const { refreshMemberMaps } = useMemberMaps();
  const { needsFolderAccess, requestFolderAccess } = useMemberMapRefresh(
    isAuthenticated,
    refreshMemberMaps,
  );

  return (
    <SettingsGroup label="다운로드">
      <SettingsRow
        title="저장 공간"
        icon="sd-storage"
        iconColor="#F59E0B"
        trailing="chevron"
        onPress={onOpenStorage}
      />
      {Platform.OS === 'android' ? (
        <SettingsRow
          title="저장 폴더"
          icon="folder-open"
          iconColor="#8B5CF6"
          value={needsFolderAccess ? undefined : '연결됨'}
          accessory={
            needsFolderAccess ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>설정 필요</Text>
              </View>
            ) : null
          }
          trailing={needsFolderAccess ? 'chevron' : 'none'}
          onPress={needsFolderAccess ? requestFolderAccess : undefined}
        />
      ) : null}
      {children}
    </SettingsGroup>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.point,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { color: colors.black, fontSize: 12, fontWeight: '700' },
});
