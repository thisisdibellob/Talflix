import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { useProfile } from '../../app/providers/ProfileProvider';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import {
  getWifiOnlyDownload,
  setWifiOnlyDownload,
} from '../../services/download/downloadPreferences';
import { openPrivacyPolicy } from '../../services/policy/privacyPolicyService';
import {
  openPlayStoreListing,
  shareApp,
} from '../../services/store/playStoreService';
import { DownloadSettingsGroup } from './components/DownloadSettingsGroup';
import { summarizeLoginMethods } from './components/LinkedAccountsGroup';
import { ProfileAvatar } from './components/ProfileAvatar';
import { useLatestVersion } from './useLatestVersion';
import {
  groupBackground,
  SettingsGroup,
  SettingsRow,
} from './components/SettingsGroup';

type Props = RootStackScreenProps<'Settings'>;

const versionName = DeviceInfo.getVersion();

export function SettingsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { member, withdraw, logout } = useAuth();
  const { profileImage, profileName } = useProfile();
  const [wifiOnly, setWifiOnly] = useState(false);

  useEffect(() => {
    let mounted = true;
    getWifiOnlyDownload()
      .then(value => mounted && setWifiOnly(value))
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const changeWifiOnly = (value: boolean) => {
    setWifiOnly(value);
    setWifiOnlyDownload(value).catch(() => {
      setWifiOnly(!value);
      Alert.alert('오류', '설정을 저장하지 못했습니다.');
    });
  };
  const wifiOnlyRow = (
    <SettingsRow
      title="Wi-Fi에서만 저장"
      icon="wifi"
      iconColor="#0EA5E9"
      toggle={{ value: wifiOnly, onValueChange: changeWifiOnly }}
    />
  );
  const { status: versionStatus, openStore } = useLatestVersion();
  const outdated = versionStatus.state === 'outdated';

  const confirmWithdraw = () => {
    Alert.alert(
      '회원 탈퇴',
      '계정과 서버에 저장된 회원 정보가 삭제됩니다. 계속할까요?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '탈퇴',
          style: 'destructive',
          onPress: () => {
            withdraw()
              .then(() => navigation.navigate('Main'))
              .catch(() =>
                Alert.alert(
                  '오류',
                  '회원 탈퇴에 실패했습니다. 다시 시도해 주세요.',
                ),
              );
          },
        },
      ],
    );
  };
  const confirmLogout = () => {
    Alert.alert('로그아웃', '현재 계정에서 로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        onPress: () => {
          logout()
            .then(() =>
              navigation.dispatch(
                CommonActions.navigate({
                  name: 'Main',
                  params: { screen: 'Home' },
                }),
              ),
            )
            .catch(() =>
              Alert.alert(
                '오류',
                '로그아웃하지 못했습니다. 다시 시도해 주세요.',
              ),
            );
        },
      },
    ]);
  };
  const rateApp = () => {
    openPlayStoreListing().catch(() =>
      Alert.alert('오류', '스토어를 열지 못했습니다.'),
    );
  };
  const share = () => {
    shareApp().catch(() => Alert.alert('오류', '공유하지 못했습니다.'));
  };
  const openPrivacy = () => {
    openPrivacyPolicy().catch(() =>
      Alert.alert('오류', '개인정보처리방침을 열지 못했습니다.'),
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="설정" onBack={navigation.goBack} insetAboveBar />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="프로필 편집"
          onPress={() => navigation.navigate('ProfileEdit')}
          style={({ pressed }) => [
            styles.profileCard,
            pressed && styles.profileCardPressed,
          ]}
        >
          <ProfileAvatar index={profileImage} size={56} />
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>
              {profileName}
            </Text>
            <Text style={styles.profileSub} numberOfLines={1}>
              {member?.email ?? '프로필 사진 · 이름 변경'}
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>

        {member ? (
          <DownloadSettingsGroup
            onOpenStorage={() => navigation.navigate('Storage')}
          >
            {wifiOnlyRow}
          </DownloadSettingsGroup>
        ) : (
          <SettingsGroup label="다운로드">{wifiOnlyRow}</SettingsGroup>
        )}

        <SettingsGroup label="지원">
          <SettingsRow
            title="문의하기"
            icon="mail-outline"
            iconColor="#3B82F6"
            trailing="chevron"
            onPress={() => navigation.navigate('Inquiry')}
          />
          <SettingsRow
            title="앱 공유하기"
            icon="share"
            iconColor="#EC4899"
            trailing="chevron"
            onPress={share}
          />
          {Platform.OS === 'android' && (
            <SettingsRow
              title="앱 평가하기"
              icon="star-outline"
              iconColor="#F59E0B"
              trailing="external"
              accessibilityRole="link"
              onPress={rateApp}
            />
          )}
          <SettingsRow
            title="개인정보처리방침"
            icon="lock-outline"
            iconColor="#6B7280"
            trailing="external"
            accessibilityRole="link"
            onPress={openPrivacy}
          />
        </SettingsGroup>

        <SettingsGroup label="정보">
          <SettingsRow
            title="앱 버전"
            icon="info-outline"
            iconColor={colors.point}
            value={versionName}
            accessory={
              versionStatus.state === 'latest' ? (
                <Text style={styles.latestText}>최신</Text>
              ) : outdated ? (
                <View style={styles.updateBadge}>
                  <Text style={styles.updateText}>업데이트</Text>
                </View>
              ) : null
            }
            trailing={outdated ? 'chevron' : 'none'}
            onPress={
              outdated
                ? () =>
                    openStore().catch(() =>
                      Alert.alert('오류', '스토어를 열지 못했습니다.'),
                    )
                : undefined
            }
          />
          <SettingsRow
            title="오픈소스 라이선스"
            icon="description"
            iconColor="#8B5CF6"
            trailing="chevron"
            onPress={() => navigation.navigate('OpenSourceLicenses')}
          />
        </SettingsGroup>

        {member ? (
          <SettingsGroup label="계정">
            <SettingsRow
              title="연결된 계정"
              icon="link"
              iconColor="#14B8A6"
              value={
                member.loginMethods
                  ? summarizeLoginMethods(member.loginMethods)
                  : undefined
              }
              trailing="chevron"
              onPress={() => navigation.navigate('LinkedAccounts')}
            />
            <SettingsRow
              title="로그아웃"
              icon="logout"
              iconColor="#6B7280"
              onPress={confirmLogout}
            />
            <SettingsRow
              title="회원 탈퇴"
              icon="person-remove"
              iconColor={colors.danger}
              destructive
              onPress={confirmWithdraw}
            />
          </SettingsGroup>
        ) : (
          <SettingsGroup label="계정">
            <SettingsRow
              title="로그인 / 회원가입"
              icon="login"
              iconColor={colors.point}
              trailing="chevron"
              onPress={() => navigation.navigate('Auth')}
            />
          </SettingsGroup>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 8 },
  profileCard: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 14,
    backgroundColor: groupBackground,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileCardPressed: { backgroundColor: colors.surface },
  profileText: { flex: 1 },
  profileName: { color: colors.text, fontSize: 17, fontWeight: '700' },
  profileSub: { color: colors.muted, fontSize: 13, marginTop: 4 },
  latestText: { color: colors.point, fontSize: 13, fontWeight: '600' },
  updateBadge: {
    backgroundColor: colors.point,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  updateText: { color: colors.black, fontSize: 12, fontWeight: '700' },
});
