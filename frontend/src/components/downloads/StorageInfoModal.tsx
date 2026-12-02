import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { colors } from '../../constants/theme';

/** Storage limit notice; any tap (or Android back) closes it. */
export function StorageInfoModal({ visible, limit, onClose }: {
  visible: boolean; limit: number; onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="안내 닫기">
        <View style={styles.card}>
          <MaterialIcons name="folder" size={32} color={colors.point} />
          <Text style={styles.title}>최대 {limit}개까지 저장할 수 있어요</Text>
          <Text style={styles.body}>
            맵은 최대 {limit}개까지 다운로드해서 저장할 수 있어요.{'\n'}
            가득 차면 가장 오래된 맵부터 정리돼요.
          </Text>
        </View>
      </Pressable>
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
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  title: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 12, textAlign: 'center' },
  body: { color: colors.secondaryText, fontSize: 13, lineHeight: 20, marginTop: 8, textAlign: 'center' },});
