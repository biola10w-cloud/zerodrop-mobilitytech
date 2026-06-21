import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import Constants from 'expo-constants';
import { i18n, setApiBaseUrl, useAuthStore, useAppStore } from '@zerodrop/shared';
import RootNavigator from './src/navigation/RootNavigator';

const API_BASE_URL = (Constants.expoConfig?.extra?.apiBaseUrl as string) ?? 'http://localhost:4000/api';

export default function App() {
  const [ready, setReady] = useState(false);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateApp = useAppStore((s) => s.hydrate);
  const languageCode = useAppStore((s) => s.languageCode);

  useEffect(() => {
    setApiBaseUrl(API_BASE_URL);
    Promise.all([hydrateAuth(), hydrateApp()]).finally(() => setReady(true));
  }, [hydrateAuth, hydrateApp]);

  useEffect(() => {
    if (ready) {
      i18n.changeLanguage(languageCode);
    }
  }, [ready, languageCode]);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0B5E59" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <RootNavigator />
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
