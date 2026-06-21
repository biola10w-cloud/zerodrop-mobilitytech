import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Location from 'expo-location';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { bookingApi, useAppStore, type VehicleType } from '@zerodrop/shared';
import type { AppStackParamList } from '../navigation/types';
import CitySwitcher from '../components/CitySwitcher';
import LanguageSwitcher from '../components/LanguageSwitcher';

type Props = NativeStackScreenProps<AppStackParamList, 'Home'>;

const VEHICLE_TYPES: VehicleType[] = ['SEDAN', 'SUV', 'TRUCK', 'MOTORCYCLE', 'VAN'];

export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const selectedCity = useAppStore((s) => s.selectedCity);

  const [vehicleType, setVehicleType] = useState<VehicleType>('SEDAN');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const useCurrentLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location permission needed', 'Enable location access to auto-fill your pickup address.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });

      const [place] = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      if (place) {
        setAddress(`${place.street ?? ''} ${place.city ?? ''}`.trim());
      }
    } finally {
      setLocating(false);
    }
  };

  const handleBook = async () => {
    if (!selectedCity) {
      Alert.alert(t('common.selectCity'), 'Please choose a city first.');
      return;
    }
    if (!coords) {
      Alert.alert('Location required', 'Tap "Use current location" to set your pickup point.');
      return;
    }

    setLoading(true);
    try {
      const booking = await bookingApi.create({
        cityId: selectedCity.id,
        vehicleType,
        scheduledAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        locationLat: coords.lat,
        locationLng: coords.lng,
        address,
      });
      navigation.navigate('BookingTracking', { bookingId: booking.id });
    } catch (err) {
      Alert.alert(t('home.bookService'), 'Could not create the booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <CitySwitcher />
        <LanguageSwitcher />
      </View>

      <Text style={styles.title}>{t('home.bookService')}</Text>

      <Text style={styles.label}>{t('home.vehicleType')}</Text>
      <View style={styles.chipRow}>
        {VEHICLE_TYPES.map((v) => (
          <Pressable
            key={v}
            style={[styles.chip, vehicleType === v && styles.chipActive]}
            onPress={() => setVehicleType(v)}
          >
            <Text style={[styles.chipText, vehicleType === v && styles.chipTextActive]}>{v}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>{t('home.pickupAddress')}</Text>
      <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="123 Main Street" />

      <Pressable style={styles.secondaryButton} onPress={useCurrentLocation} disabled={locating}>
        {locating ? <ActivityIndicator /> : <Text style={styles.secondaryButtonText}>Use current location</Text>}
      </Pressable>

      <Pressable style={styles.primaryButton} onPress={handleBook} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>{t('home.confirmBooking')}</Text>}
      </Pressable>

      <Pressable onPress={() => navigation.navigate('History')}>
        <Text style={styles.link}>{t('history.title')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 60, backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#0B5E59', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginTop: 16, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#0B5E59', marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: '#0B5E59' },
  chipText: { color: '#0B5E59', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, fontSize: 16 },
  secondaryButton: { marginTop: 12, padding: 12, alignItems: 'center' },
  secondaryButtonText: { color: '#0B5E59', fontWeight: '600' },
  primaryButton: { backgroundColor: '#0B5E59', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 24 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { color: '#0B5E59', textAlign: 'center', marginTop: 24 },
});
