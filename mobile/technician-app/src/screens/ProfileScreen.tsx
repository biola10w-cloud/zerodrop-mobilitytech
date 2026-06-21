import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { authApi, useAuthStore } from '@zerodrop/shared';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, refreshToken, clearSession } = useAuthStore();

  const handleLogout = async () => {
    if (refreshToken) {
      authApi.logout(refreshToken).catch(() => undefined);
    }
    await clearSession();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.name}>{user?.fullName}</Text>
      <Text style={styles.email}>{user?.email}</Text>

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>{t('auth.logout')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#fff' },
  name: { fontSize: 22, fontWeight: '800', color: '#0B5E59' },
  email: { fontSize: 15, color: '#666', marginTop: 4 },
  logoutButton: { marginTop: 32, backgroundColor: '#c0392b', borderRadius: 10, padding: 14, alignItems: 'center' },
  logoutButtonText: { color: '#fff', fontWeight: '700' },
});
