import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { bookingApi, type Booking } from '@zerodrop/shared';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'History'>;

export default function HistoryScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [bookings, setBookings] = useState<Booking[]>([]);

  useFocusEffect(
    useCallback(() => {
      bookingApi.list().then(setBookings).catch(() => undefined);
    }, [])
  );

  const promptReview = (booking: Booking) => {
    Alert.prompt?.(
      t('history.leaveReview'),
      'Rate 1-5',
      async (value) => {
        const rating = Number(value);
        if (rating >= 1 && rating <= 5) {
          await bookingApi.leaveReview(booking.id, rating);
        }
      },
      'plain-text'
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('history.title')}</Text>
      <FlatList
        data={bookings}
        keyExtractor={(b) => b.id}
        ListEmptyComponent={<Text style={styles.empty}>{t('history.empty')}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => navigation.navigate('BookingTracking', { bookingId: item.id })}>
            <Text style={styles.cardAddress}>{item.address}</Text>
            <Text style={styles.cardMeta}>
              {item.vehicleType} · {item.status} · {item.currency} {item.price}
            </Text>
            {item.status === 'COMPLETED' && !item.afterPhotoUrl ? null : null}
            {item.status === 'COMPLETED' && (
              <Pressable onPress={() => promptReview(item)}>
                <Text style={styles.reviewLink}>{t('history.leaveReview')}</Text>
              </Pressable>
            )}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '800', color: '#0B5E59', marginBottom: 16 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
  card: { padding: 16, borderRadius: 12, backgroundColor: '#f7f7f7', marginBottom: 12 },
  cardAddress: { fontSize: 16, fontWeight: '700' },
  cardMeta: { fontSize: 13, color: '#666', marginTop: 4 },
  reviewLink: { color: '#0B5E59', fontWeight: '600', marginTop: 8 },
});
