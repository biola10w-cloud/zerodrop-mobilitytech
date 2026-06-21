import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { City } from '../types';
import type { CountryOption } from '../data/countries';

interface AppState {
  hasOnboarded: boolean;
  selectedCountry: CountryOption | null;
  selectedCity: City | null;
  languageCode: string;
  setSelectedCountry: (country: CountryOption) => Promise<void>;
  setSelectedCity: (city: City) => Promise<void>;
  setLanguageCode: (code: string) => Promise<void>;
  /** Marks the one-time onboarding flow (country, and city if applicable) as complete. */
  completeOnboarding: () => Promise<void>;
  /** Lets a user revisit onboarding later, e.g. from a "change country" profile setting. */
  resetOnboarding: () => Promise<void>;
  hydrate: () => Promise<void>;
}

const ONBOARDED_KEY = 'zerodrop:hasOnboarded';
const COUNTRY_KEY = 'zerodrop:selectedCountry';
const CITY_KEY = 'zerodrop:selectedCity';
const LANG_KEY = 'zerodrop:languageCode';

export const useAppStore = create<AppState>((set) => ({
  hasOnboarded: false,
  selectedCountry: null,
  selectedCity: null,
  languageCode: 'en',

  setSelectedCountry: async (country) => {
    set({ selectedCountry: country });
    await AsyncStorage.setItem(COUNTRY_KEY, JSON.stringify(country));
  },

  setSelectedCity: async (city) => {
    set({ selectedCity: city });
    await AsyncStorage.setItem(CITY_KEY, JSON.stringify(city));
  },

  setLanguageCode: async (code) => {
    set({ languageCode: code });
    await AsyncStorage.setItem(LANG_KEY, code);
  },

  completeOnboarding: async () => {
    set({ hasOnboarded: true });
    await AsyncStorage.setItem(ONBOARDED_KEY, '1');
  },

  resetOnboarding: async () => {
    set({ hasOnboarded: false, selectedCountry: null, selectedCity: null });
    await AsyncStorage.multiRemove([ONBOARDED_KEY, COUNTRY_KEY, CITY_KEY]);
  },

  hydrate: async () => {
    const [onboarded, countryRaw, cityRaw, lang] = await Promise.all([
      AsyncStorage.getItem(ONBOARDED_KEY),
      AsyncStorage.getItem(COUNTRY_KEY),
      AsyncStorage.getItem(CITY_KEY),
      AsyncStorage.getItem(LANG_KEY),
    ]);
    set({
      hasOnboarded: onboarded === '1',
      selectedCountry: countryRaw ? JSON.parse(countryRaw) : null,
      selectedCity: cityRaw ? JSON.parse(cityRaw) : null,
      languageCode: lang || 'en',
    });
  },
}));
