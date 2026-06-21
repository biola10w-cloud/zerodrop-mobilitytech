import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { bookingApi, type Booking, type BookingStatus } from '@zerodrop/shared';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'JobDetail'>;

const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus>> = {
  ASSIGNED: 'EN_ROUTE',
  EN_ROUTE: 'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
};

export default function JobDetailScreen({ route }: Props) {
  const { t } = useTranslation();
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(() => {
    bookingApi.get(bookingId).then(setBooking).catch(() => undefined);
  }, [bookingId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const advanceStatus = async () => {
    if (!booking) return;
    const next = NEXT_STATUS[booking.status];
    if (!next) return;

    if (next === 'COMPLETED' && (!booking.beforePhotoUrl || !booking.afterPhotoUrl)) {
      Alert.alert('Photos required', 'Upload both before and after photos before completing the job.');
      return;
    }

    setUpdating(true);
    try {
      const updated = await bookingApi.updateStatus(booking.id, next);
      setBooking(updated);
    } finally {
      setUpdating(false);
    }
  };

  const pickAndUpload = async (type: 'before' | 'after') => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (result.canceled || !booking) return;

    const asset = result.assets[0];
    setUpdating(true);
    try {
      const updated = await bookingApi.uploadPhoto(booking.id, type, asset.uri, asset.mimeType ?? 'image/jpeg');
      setBooking(updated);
    } finally {
      setUpdating(false);
    }
  };

  if (!booking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0B5E59" />
      </View>
    );
  }

  const nextStatus = NEXT_STATUS[booking.status];
  const buttonLabel = booking.status === 'IN_PROGRESS' ? t('technician.completeJob') : t('technician.startJob');

  return (
    <View style={styles.container}>
      <Text style={styles.address}>{booking.address}</Text>
      <Text style={styles.meta}>
        {booking.vehicleType} · {booking.currency} {booking.price}
      </Text>
      <Text style={styles.status}>{booking.status}</Text>

      <View style={styles.photoRow}>
        <View style={styles.photoSlot}>
          <Text style={styles.photoLabel}>{t('technician.uploadBefore')}</Text>
          {booking.beforePhotoUrl ? (
            <Image source={{ uri: booking.beforePhotoUrl }} style={styles.photo} />
          ) : (
            <Pressable style={styles.photoButton} onPress={() => pickAndUpload('before')}>
              <Text style={styles.photoButtonText}>+</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.photoSlot}>
          <Text style={styles.photoLabel}>{t('technician.uploadAfter')}</Text>
          {booking.afterPhotoUrl ? (
            <Image source={{ uri: booking.afterPhotoUrl }} style={styles.photo} />
          ) : (
            <Pressable
              style={styles.photoButton}
              onPress={() => pickAndUpload('after')}
              disabled={booking.status !== 'IN_PROGRESS'}
            >
              <Text style={styles.photoButtonText}>+</Text>
            </Pressable>
          )}
        </View>
      </View>

      {nextStatus && (
        <Pressable style={styles.actionButton} onPress={advanceStatus} disabled={updating}>
          {updating ? <ActivityIndicator color="#fff" /> : <Text style={styles.actionButtonText}>{buttonLabel}</Text>}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  address: { fontSize: 20, fontWeight: '800', color: '#0B5E59' },
  meta: { fontSize: 15, color: '#666', marginTop: 4 },
  status: { fontSize: 13, fontWeight: '700', color: '#E07A3F', marginTop: 8 },
  photoRow: { flexDirection: 'row', gap: 16, marginTop: 24 },
  photoSlot: { flex: 1 },
  photoLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  photo: { width: '100%', height: 140, borderRadius: 12 },
  photoButton: { width: '100%', height: 140, borderRadius: 12, borderWidth: 2, borderColor: '#0B5E59', borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  photoButtonText: { fontSize: 32, color: '#0B5E59' },
  actionButton: { backgroundColor: '#0B5E59', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 32 },
  actionButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
