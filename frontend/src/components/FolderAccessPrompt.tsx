import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

/** Asks for Download/Talflix access only when the user taps the button. */
export function FolderAccessPrompt({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>
        다운로드한 맵을 보려면 Download/Talflix 폴더를 저장공간으로 설정해 주세요.
      </Text>
      <Pressable style={styles.button} onPress={onPress}>
        <Text style={styles.buttonText}>저장공간 설정하기</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginHorizontal: 20, marginVertical: 14, alignItems: 'center' },
  message: { color: colors.muted, fontSize: 12, lineHeight: 20, textAlign: 'center' },
  button: {
    marginTop: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.point,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  buttonText: { color: colors.point, fontSize: 13, fontWeight: '700' },
});
