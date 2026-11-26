import React, { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '../../app/navigation/types';
import { useAuth } from '../../app/providers/AuthProvider';
import { ScreenHeader } from '../../components/ScreenHeader';
import { colors } from '../../constants/theme';
import { LinkedAccountsGroup } from './components/LinkedAccountsGroup';

type Props = RootStackScreenProps<'LinkedAccounts'>;

export function LinkedAccountsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { member, refreshMember } = useAuth();
  const loginMethods = member?.loginMethods;

  // 다른 기기에서 연결했을 수 있으니 들어올 때마다 최신 정보로 맞춘다.
  useEffect(() => {
    refreshMember().catch(() => undefined);
  }, [refreshMember]);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="연결된 계정"
        onBack={navigation.goBack}
        insetAboveBar
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {loginMethods ? (
          <LinkedAccountsGroup loginMethods={loginMethods} />
        ) : (
          <ActivityIndicator style={styles.loading} color={colors.point} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 40 },
});
