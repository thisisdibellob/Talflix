import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import DeviceInfo from 'react-native-device-info';
import { useAppState } from '../../app/AppState';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import type { RootStackParamList } from '../../types/content';
import { LegacyIcon } from '../../components/LegacyIcon';
import { openPrivacyPolicy } from '../../services/privacyPolicyService';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const versionName = DeviceInfo.getVersion();

function Accordion({
  title,
  open,
  onPress,
  children,
}: React.PropsWithChildren<{
  title: string;
  open: boolean;
  onPress: () => void;
}>) {
  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionHeader} onPress={onPress}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <LegacyIcon name="arrow" size={18} color={colors.muted} />
        </View>
      </Pressable>
      {open && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const { member, profileImage, profileName, updateProfile, withdraw, logout } =
    useAppState();
  const [selectedImage, setSelectedImage] = useState(profileImage);
  const [name, setName] = useState(profileName);
  const [open, setOpen] = useState<
    'profile' | 'account' | 'question' | 'version' | null
  >(null);
  const saveName = (value: string) => {
    setName(value);
    updateProfile(selectedImage, value);
  };
  const chooseImage = (value: number) => {
    setSelectedImage(value);
    updateProfile(value, name);
  };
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
                Alert.alert('오류', '회원 탈퇴에 실패했습니다. 다시 시도해 주세요.'),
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
                CommonActions.navigate({ name: 'Main', params: { screen: 'Home' } }),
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
  const openPrivacy = () => {
    openPrivacyPolicy().catch(() =>
      Alert.alert('오류', '개인정보처리방침을 열지 못했습니다.'),
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Accordion
          title="프로필 설정"
          open={open === 'profile'}
          onPress={() => setOpen(open === 'profile' ? null : 'profile')}
        >
          <Text style={styles.label}>프로필 사진</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.profiles}
          >
            {[0, 1, 2, 3, 4].map(index => {
              const image =
                index > 0 ? getImageAsset(`profile_${index}`) : undefined;
              return (
                <Pressable
                  key={index}
                  onPress={() => chooseImage(index)}
                  style={[
                    styles.profileFrame,
                    selectedImage === index && styles.selectedProfile,
                  ]}
                >
                  {image ? (
                    <Image source={image} style={styles.profileImage} />
                  ) : (
                    <View style={styles.profileImage} />
                  )}
                  {selectedImage === index && (
                    <View style={styles.check}>
                      <LegacyIcon name="check" size={20} color={colors.text} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.label}>프로필 이름</Text>
          <TextInput
            value={name}
            onChangeText={saveName}
            placeholder="프로필 이름을 입력하세요"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
        </Accordion>
        {member && (
          <Accordion
            title="계정 관리"
            open={open === 'account'}
            onPress={() => setOpen(open === 'account' ? null : 'account')}
          >
            <Text style={styles.accountEmail}>{member.email}</Text>
            <Pressable style={styles.withdrawButton} onPress={confirmWithdraw}>
              <Text style={styles.withdrawText}>회원 탈퇴</Text>
            </Pressable>
          </Accordion>
        )}
        <Accordion
          title="문의 사항"
          open={open === 'question'}
          onPress={() => setOpen(open === 'question' ? null : 'question')}
        >
          <Text style={styles.bodyText}>
            {
              '앱 관련 제보나 문의 사항은 이메일 thisisdibellob@gmail.com로 문의주시길 바랍니다.\n\n특정 컨텐츠와 관련하여 문제가 제시될 시 임의로 수정 혹은 삭제 조치가 이루어질 수 있습니다.'
            }
          </Text>
        </Accordion>
        <Accordion
          title="앱 버전"
          open={open === 'version'}
          onPress={() => setOpen(open === 'version' ? null : 'version')}
        >
          <Text style={styles.bodyText}>
            앱 버전 정보 : talflix ver.{versionName}
          </Text>
        </Accordion>
        <View style={styles.section}>
          <Pressable
            accessibilityRole="link"
            style={styles.sectionHeader}
            onPress={openPrivacy}
          >
            <Text style={styles.sectionTitle}>개인정보처리방침</Text>
            <LegacyIcon name="arrow" size={18} color={colors.muted} />
          </Pressable>
        </View>
        {member && (
          <Pressable style={styles.logoutButton} onPress={confirmLogout}>
            <Text style={styles.logoutText}>로그아웃</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 100 },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surface,
    marginHorizontal: 20,
  },
  sectionHeader: { height: 50, flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, color: colors.text, fontSize: 15 },
  sectionBody: { paddingBottom: 20 },
  label: {
    color: colors.muted,
    fontSize: 12,
    marginLeft: 5,
    marginVertical: 10,
  },
  profiles: { gap: 20, paddingVertical: 8 },
  profileFrame: {
    width: 100,
    height: 130,
    alignItems: 'center',
  },
  selectedProfile: {},
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
  },
  check: {
    position: 'absolute',
    bottom: 0,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 40,
    backgroundColor: colors.surface,
    borderRadius: 5,
    paddingHorizontal: 15,
    color: colors.text,
  },
  bodyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginHorizontal: 10,
    marginTop: 10,
  },
  accountEmail: { color: colors.muted, fontSize: 13, marginVertical: 12 },
  withdrawButton: {
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    borderRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  withdrawText: { color: colors.danger, fontSize: 13 },
  logoutButton: {
    alignSelf: 'center',
    marginTop: 40,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.muted,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  logoutText: { color: colors.muted, fontSize: 12 },
});
