import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SUPPORTED_COUNTRIES, cityApi, useAppStore, i18n, type CountryOption } from '@zerodrop/shared';
import type { OnboardingStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'CountrySelect'>;

export default function CountrySelectScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const setSelectedCountry = useAppStore((s) => s.setSelectedCountry);
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const setLanguageCode = useAppStore((s) => s.setLanguageCode);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [loadingCode, setLoadingCode] = useState<string | null>(null);

  const selectCountry = async (country: CountryOption) => {
    setLoadingCode(country.code);
    try {
      // Country choice sets the default language immediately — the user can
      // still override it later via the in-app language switcher.
      await setSelectedCountry(country);
      await setLanguageCode(country.defaultLanguage);
      await i18n.changeLanguage(country.defaultLanguage);

      const allCities = await cityApi.list().catch(() => []);
      const citiesInCountry = allCities.filter((c) => c.countryCode === country.code);

      if (citiesInCountry.length === 1) {
        await setSelectedCity(citiesInCountry[0]);
        await completeOnboarding();
      } else if (citiesInCountry.length > 1) {
        navigation.navigate('CitySelect', { countryCode: country.code });
      } else {
        // No active city yet in this country — still let them through;
        // booking will surface a clear "not supported yet" message.
        await completeOnboarding();
      }
    } finally {
      setLoadingCode(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ZeroDrop</Text>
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
  title: { fontSize: 32, fontWeight: '800', color: '#0B5E59', textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginTop: 8, marginBottom: 32 },
  list: { paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, backgroundColor: '#f7f7f7', marginBottom: 10 },
  flag: { fontSize: 28, marginRight: 14 },
  rowText: { fontSize: 17, fontWeight: '600', flex: 1 },
  spinner: { marginLeft: 8 },
});
