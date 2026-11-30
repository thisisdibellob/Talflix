import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

type Props = {
  visible: boolean;
  message?: string;
  accessibilityLabel?: string;
};

/** 화면 전체를 덮는 "불러오는 중" 팝업. 뒤로가기로 닫히지 않는다. */
export function LoadingOverlay({
  visible,
  message = '불러오는 중...',
  accessibilityLabel = '불러오는 중',
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => undefined}
    >
      <View
        style={styles.overlay}
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
      >
        <View style={styles.panel}>
          <ActivityIndicator size="large" color={colors.point} />
          <Text style={styles.text}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  panel: {
    minWidth: 150,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  text: {
    marginTop: 12,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
