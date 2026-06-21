import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_COUNTRIES, useAppStore, i18n, type CountryOption } from '@zerodrop/shared';

export default function CountrySelectScreen() {
  const { t } = useTranslation();
  const setSelectedCountry = useAppStore((s) => s.setSelectedCountry);
  const setLanguageCode = useAppStore((s) => s.setLanguageCode);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [loadingCode, setLoadingCode] = useState<string | null>(null);

  const selectCountry = async (country: CountryOption) => {
    setLoadingCode(country.code);
    try {
      await setSelectedCountry(country);
      await setLanguageCode(country.defaultLanguage);
      await i18n.changeLanguage(country.defaultLanguage);
      await completeOnboarding();
    } finally {
      setLoadingCode(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ZeroDrop{'\n'}Technician</Text>
      <Text style={styles.subtitle}>{t('onboarding.selectCountryPrompt')}</Text>

      <FlatList
        data={SUPPORTED_COUNTRIES}
        keyExtractor={(c) => c.code}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => selectCountry(item)} disabled={loadingCode !== null}>
            <Text style={styles.flag}>{item.flag}</Text>
            <Text style={styles.rowText}>{item.name}</Text>
            {loadingCode === item.code && <ActivityIndicator style={styles.spinner} />}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 80, paddingHorizontal: 24, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '800', color: '#0B5E59', textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginTop: 8, marginBottom: 32 },
  list: { paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: '#f7f7f7', marginBottom: 10 },
  flag: { fontSize: 28, marginRight: 14 },
  rowText: { fontSize: 17, fontWeight: '600', flex: 1 },
  spinner: { marginLeft: 8 },
});
