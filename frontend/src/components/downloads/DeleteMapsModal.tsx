import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';

export function formatMegabytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DeleteMapsModal({ visible, count, bytes, deleting, onCancel, onConfirm }: {
  visible: boolean;
  count: number;
  bytes: number;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancel = deleting ? undefined : onCancel;
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={cancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>맵 파일 {count}개를 삭제하겠습니까?</Text>
          <View style={styles.size}>
            <Text style={styles.sizeLabel}>삭제할 용량</Text>
            <Text style={styles.sizeValue}>{formatMegabytes(bytes)}</Text>
          </View>
          <Text style={styles.note}>삭제한 맵은 다시 다운로드해야 열 수 있어요.</Text>
          <View style={styles.buttons}>
            <Pressable
              style={[styles.button, styles.cancel]}
              onPress={cancel}
              disabled={deleting}
              accessibilityRole="button"
            >
              <Text style={styles.cancelText}>취소하기</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.danger]}
              onPress={onConfirm}
              disabled={deleting}
              accessibilityRole="button"
              accessibilityState={{ busy: deleting }}
            >
              {deleting
                ? <ActivityIndicator color={colors.text} />
                : <Text style={styles.dangerText}>삭제하기</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    paddingTop: 24,
    paddingBottom: 18,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  title: { color: colors.text, fontSize: 17, fontWeight: '700', lineHeight: 24, textAlign: 'center' },
  size: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  sizeLabel: { color: colors.muted, fontSize: 13 },
  sizeValue: { color: colors.text, fontSize: 16, fontWeight: '700' },
  note: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 8, marginTop: 20 },
  button: { flex: 1, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: '#3A3C44' },
  danger: { backgroundColor: colors.danger },
  cancelText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  dangerText: { color: colors.text, fontSize: 15, fontWeight: '700' },
});
