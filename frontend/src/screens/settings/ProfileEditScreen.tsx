import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useProfile } from '../../app/providers/ProfileProvider';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { ProfileAvatar } from './components/ProfileAvatar';

type Props = RootStackScreenProps<'ProfileEdit'>;

/** 0번은 빈 원, 1~9번은 assets/images/profile_N.jpg. */
const PROFILE_IMAGES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function ProfileEditScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { profileImage, profileName, updateProfile } = useProfile();
  const [selectedImage, setSelectedImage] = useState(profileImage);
  const [name, setName] = useState(profileName);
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
      <ScreenHeader
        title="프로필 편집"
        onBack={navigation.goBack}
        insetAboveBar
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.preview}>
          <ProfileAvatar index={selectedImage} size={104} />
        </View>
        <Text style={styles.label}>프로필 사진</Text>
        <View style={styles.images}>
          {PROFILE_IMAGES.map(index => {
            const selected = selectedImage === index;
            return (
              <View key={index} style={styles.imageCell}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`프로필 사진 ${index + 1}`}
                  onPress={() => chooseImage(index)}
                  style={[styles.imageFrame, selected && styles.selectedFrame]}
                >
                  <ProfileAvatar index={index} size={52} />
                  {selected && (
                    <View style={styles.check}>
                      <MaterialIcons
                        name="check"
                        size={12}
                        color={colors.black}
                      />
                    </View>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
        <Text style={styles.label}>프로필 이름</Text>
        <TextInput
          value={name}
          onChangeText={saveName}
          placeholder="프로필 이름을 입력하세요"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20 },
  preview: { alignItems: 'center', marginTop: 8, marginBottom: 12 },
  label: { color: colors.muted, fontSize: 12, marginTop: 24, marginBottom: 10 },
  images: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  imageCell: { width: '20%', alignItems: 'center' },
  imageFrame: {
    padding: 3,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedFrame: { borderColor: colors.point },
  check: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.point,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 15,
  },
});
