export interface CountryOption {
  code: string; // ISO 3166-1 alpha-2, matches City.countryCode on the backend
  name: string;
  flag: string;
  defaultLanguage: string; // must match a code in SUPPORTED_LANGUAGES
}

// Mirrors the cities currently seeded on the backend (Lagos, Madrid, London,
// Berlin, Paris). Admins adding a new city in an unlisted country should add
// it here too — the onboarding screen only offers countries listed below.
export const SUPPORTED_COUNTRIES: CountryOption[] = [
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬', defaultLanguage: 'yo' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', defaultLanguage: 'es' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', defaultLanguage: 'en' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', defaultLanguage: 'en' },
  { code: 'FR', name: 'France', flag: '🇫🇷', defaultLanguage: 'fr' },
];

export function getCountryByCode(code: string): CountryOption | undefined {
  return SUPPORTED_COUNTRIES.find((c) => c.code === code);
}
