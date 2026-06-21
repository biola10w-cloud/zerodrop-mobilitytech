import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { bookingApi, useBookingRoom, type Booking, type BookingStatus } from '@zerodrop/shared';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingTracking'>;

const SOCKET_URL = (Constants.expoConfig?.extra?.socketUrl as string) ?? 'http://localhost:4000';

const STATUS_LABEL_KEY: Record<BookingStatus, string> = {
  PENDING: 'tracking.waitingForTechnician',
  ASSIGNED: 'tracking.waitingForTechnician',
  EN_ROUTE: 'tracking.enRoute',
  IN_PROGRESS: 'tracking.inProgress',
  COMPLETED: 'tracking.completed',
  CANCELLED: 'tracking.completed',
  DISPUTED: 'tracking.completed',
};

export default function BookingTrackingScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [technicianPos, setTechnicianPos] = useState<{ lat: number; lng: number } | null>(null);

  const socket = useBookingRoom(SOCKET_URL, bookingId);

  const refresh = useCallback(() => {
    bookingApi.get(bookingId).then(setBooking).catch(() => undefined);
  }, [bookingId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onLocation = (payload: { lat: number; lng: number }) => setTechnicianPos(payload);
    socket.on('technician:location', onLocation);
    return () => {
      socket.off('technician:location', onLocation);
    };
  }, [socket]);

  // Poll every 15s as a fallback in case a socket event is missed (e.g. brief disconnect)
  useEffect(() => {
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  if (!booking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0B5E59" />
      </View>
    );
  }

  const markerLat = technicianPos?.lat ?? booking.technician?.currentLat ?? booking.locationLat;
  const markerLng = technicianPos?.lng ?? booking.technician?.currentLng ?? booking.locationLng;

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: booking.locationLat,
          longitude: booking.locationLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Marker coordinate={{ latitude: booking.locationLat, longitude: booking.locationLng }} title="Pickup" pinColor="#0B5E59" />
        {booking.technician && (
          <Marker coordinate={{ latitude: markerLat, longitude: markerLng }} title="Technician" pinColor="#E07A3F" />
        )}
      </MapView>

      <View style={styles.panel}>
        <Text style={styles.title}>{t('tracking.title')}</Text>
        <Text style={styles.status}>{t(STATUS_LABEL_KEY[booking.status])}</Text>
        {booking.technician?.user && <Text style={styles.techName}>{booking.technician.user.fullName}</Text>}

        <Pressable style={styles.chatButton} onPress={() => navigation.navigate('Chat', { bookingId })}>
          <Text style={styles.chatButtonText}>{t('tracking.chat')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  panel: { padding: 20, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  title: { fontSize: 20, fontWeight: '800', color: '#0B5E59' },
  status: { fontSize: 16, marginTop: 6, color: '#444' },
  techName: { fontSize: 14, marginTop: 4, color: '#888' },
  chatButton: { backgroundColor: '#0B5E59', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 16 },
  chatButtonText: { color: '#fff', fontWeight: '700' },
});
