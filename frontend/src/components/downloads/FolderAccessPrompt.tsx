import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../../constants/theme';

/** Asks for Download/Talflix access only when the user taps the button. */
export function FolderAccessPrompt({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.container}>
      <MaterialIcons name="file-download" size={34} color={colors.muted} />
      <Text style={styles.message}>
        다운로드 폴더를 연결하면{'\n'}맵이 여기에 표시돼요
      </Text>
      <Pressable style={styles.button} onPress={onPress} accessibilityRole="button">
        <Text style={styles.buttonText}>저장공간 연결하기</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginVertical: 8,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#4A4C55',
    borderRadius: 12,
  },
  message: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  button: {
    borderWidth: 1,
    borderColor: colors.point,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  buttonText: { color: colors.point, fontSize: 12, fontWeight: '700' },
});
