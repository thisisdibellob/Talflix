import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { openSourceLicenseGroups } from '../../data/licenses.generated';
import { SettingsGroup } from './components/SettingsGroup';

type Props = RootStackScreenProps<'OpenSourceLicenses'>;

export function OpenSourceLicensesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="오픈소스 라이선스"
        onBack={navigation.goBack}
        insetAboveBar
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <SettingsGroup>
          {openSourceLicenseGroups.map((group, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('OpenSourceLicenseDetail', { index })
              }
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.title}>
                  {group.license}
                  <Text style={styles.count}>
                    {'  '}
                    {group.packages.length}개
                  </Text>
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {group.packages.map(item => item.name).join(', ')}
                </Text>
              </View>
              <MaterialIcons
                name="chevron-right"
                size={20}
                color={colors.muted}
              />
            </Pressable>
          ))}
        </SettingsGroup>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  row: {
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { backgroundColor: colors.surface },
  rowText: { flex: 1 },
  title: { color: colors.text, fontSize: 15 },
  count: { color: colors.muted, fontSize: 13 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
