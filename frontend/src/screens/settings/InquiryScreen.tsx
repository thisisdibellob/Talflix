import React from 'react';
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { groupBackground } from './components/SettingsGroup';

type Props = RootStackScreenProps<'Inquiry'>;

const SUPPORT_EMAIL = 'thisisdibellob@gmail.com';

export function InquiryScreen({ navigation }: Props) {
  const sendMail = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() =>
      Alert.alert('메일 앱을 열지 못했습니다.', SUPPORT_EMAIL),
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="문의하기" onBack={navigation.goBack} insetAboveBar />
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.body}>
            앱 관련 제보나 문의 사항은 아래 이메일로 보내 주세요.
          </Text>
          <Text selectable style={styles.email}>
            {SUPPORT_EMAIL}
          </Text>
        </View>
        <Text style={styles.notice}>
          특정 컨텐츠와 관련하여 문제가 제시될 시 임의로 수정 혹은 삭제 조치가
          이루어질 수 있습니다.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={sendMail}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>이메일 보내기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8 },
  card: { backgroundColor: groupBackground, borderRadius: 14, padding: 16 },
  body: { color: colors.text, fontSize: 14, lineHeight: 21 },
  email: {
    color: colors.point,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
  },
  notice: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
    marginHorizontal: 4,
  },
  button: {
    height: 48,
    marginTop: 28,
    borderRadius: 10,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: colors.black, fontSize: 15, fontWeight: '700' },
});
