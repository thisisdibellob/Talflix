import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppState } from '../../app/AppState';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { getImageAsset } from '../../data/images.generated';
import type { RootStackParamList } from '../../types/content';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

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
        <Text style={styles.arrow}>{open ? '⌃' : '⌄'}</Text>
      </Pressable>
      {open && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const { profileImage, profileName, updateProfile } = useAppState();
  const [selectedImage, setSelectedImage] = useState(profileImage);
  const [name, setName] = useState(profileName);
  const [open, setOpen] = useState<'profile' | 'question' | 'version' | null>(
    null,
  );
  const saveName = (value: string) => {
    setName(value);
    updateProfile(selectedImage, value);
  };
  const chooseImage = (value: number) => {
    setSelectedImage(value);
    updateProfile(value, name);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="설정" onBack={navigation.goBack} />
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
                    <Text style={styles.check}>✓</Text>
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
        <Accordion
          title="문의"
          open={open === 'question'}
          onPress={() => setOpen(open === 'question' ? null : 'question')}
        >
          <Text style={styles.bodyText}>
            앱 관련 문의는 개발자에게 전달해주세요.
          </Text>
        </Accordion>
        <Accordion
          title="앱 버전"
          open={open === 'version'}
          onPress={() => setOpen(open === 'version' ? null : 'version')}
        >
          <Text style={styles.bodyText}>talflix ver.1.3.2</Text>
        </Accordion>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 80 },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surface,
  },
  sectionHeader: { height: 54, flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, color: colors.text, fontSize: 15 },
  arrow: { color: colors.muted, fontSize: 22 },
  sectionBody: { paddingBottom: 20 },
  label: { color: colors.muted, fontSize: 12, marginVertical: 10 },
  profiles: { gap: 16, paddingVertical: 8 },
  profileFrame: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  selectedProfile: { borderColor: colors.point },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 43,
    backgroundColor: colors.muted,
  },
  check: {
    position: 'absolute',
    bottom: -8,
    alignSelf: 'center',
    color: colors.text,
    backgroundColor: colors.point,
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: 'center',
  },
  input: {
    height: 44,
    backgroundColor: colors.surface,
    borderRadius: 9,
    paddingHorizontal: 14,
    color: colors.text,
  },
  bodyText: { color: colors.secondaryText, lineHeight: 22 },
});
