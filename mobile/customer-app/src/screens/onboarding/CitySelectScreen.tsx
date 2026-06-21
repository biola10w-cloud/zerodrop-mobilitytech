import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { cityApi, useAppStore, type City } from '@zerodrop/shared';
import type { OnboardingStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'CitySelect'>;

export default function CitySelectScreen({ route }: Props) {
  const { t } = useTranslation();
  const { countryCode } = route.params;
  const setSelectedCity = useAppStore((s) => s.setSelectedCity);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cityApi
      .list()
      .then((all) => setCities(all.filter((c) => c.countryCode === countryCode)))
      .finally(() => setLoading(false));
  }, [countryCode]);

  const selectCity = async (city: City) => {
    await setSelectedCity(city);
    await completeOnboarding();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0B5E59" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('onboarding.selectCityPrompt')}</Text>

      <FlatList
        data={cities}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => selectCity(item)}>
            <Text style={styles.rowText}>{item.name}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 40, paddingHorizontal: 24, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: '#0B5E59', marginBottom: 24 },
  list: { paddingBottom: 40 },
  row: { padding: 16, borderRadius: 12, backgroundColor: '#f7f7f7', marginBottom: 10 },
  rowText: { fontSize: 17, fontWeight: '600' },
});
