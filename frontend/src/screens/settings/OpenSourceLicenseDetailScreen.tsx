import React from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { openSourceLicenseGroups } from '../../data/licenses.generated';
import { groupBackground } from './components/SettingsGroup';

type Props = RootStackScreenProps<'OpenSourceLicenseDetail'>;

const openUrl = (url: string) => Linking.openURL(url).catch(() => undefined);

export function OpenSourceLicenseDetailScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const group = openSourceLicenseGroups[route.params.index];
  if (!group) return null;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={group.license}
        onBack={navigation.goBack}
        insetAboveBar
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
      >
        <Text style={styles.label}>
          사용한 패키지 {group.packages.length}개
        </Text>
        <View style={styles.card}>
          {group.packages.map((item, index) => (
            <View
              key={`${item.name}@${item.version}`}
              style={[styles.package, index > 0 && styles.divided]}
            >
              <Text
                style={styles.name}
                accessibilityRole={item.url ? 'link' : undefined}
                onPress={item.url ? () => openUrl(item.url!) : undefined}
              >
                {item.name}
                <Text style={styles.version}> {item.version}</Text>
              </Text>
              {item.copyrights.map(line => (
                <Text key={line} style={styles.copyright}>
                  {line}
                </Text>
              ))}
              {item.notice ? (
                <Text selectable style={styles.notice}>
                  {item.notice}
                </Text>
              ) : null}
            </View>
          ))}
        </View>

        <Text style={styles.label}>라이선스 전문</Text>
        <View style={styles.card}>
          {group.text ? (
            <Text selectable style={styles.licenseText}>
              {group.text}
            </Text>
          ) : (
            <Text style={styles.copyright}>
              이 패키지는 라이선스 파일을 포함하지 않습니다. 전문은{' '}
              {group.textUrl ? (
                <Text
                  accessibilityRole="link"
                  style={styles.link}
                  onPress={() => openUrl(group.textUrl!)}
                >
                  {group.textUrl}
                </Text>
              ) : (
                '패키지 저장소'
              )}
              에서 확인할 수 있습니다.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16 },
  label: {
    color: colors.muted,
    fontSize: 12,
    marginLeft: 4,
    marginTop: 16,
    marginBottom: 8,
  },
  card: { backgroundColor: groupBackground, borderRadius: 14, padding: 16 },
  package: { paddingVertical: 10 },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surface,
  },
  name: { color: colors.text, fontSize: 14, fontWeight: '600' },
  version: { color: colors.muted, fontSize: 12, fontWeight: '400' },
  copyright: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  notice: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
    fontFamily: mono,
  },
  licenseText: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 16,
    fontFamily: mono,
  },
  link: { color: colors.point },
});
