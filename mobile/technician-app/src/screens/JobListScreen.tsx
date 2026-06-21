import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Switch, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import * as Location from 'expo-location';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { bookingApi, technicianApi, getSocket, type Booking } from '@zerodrop/shared';
import Constants from 'expo-constants';
import type { AppStackParamList } from '../navigation/types';
import LanguageSwitcher from '../components/LanguageSwitcher';

type Props = NativeStackScreenProps<AppStackParamList, 'JobList'>;

const SOCKET_URL = (Constants.expoConfig?.extra?.socketUrl as string) ?? 'http://localhost:4000';

export default function JobListScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<Booking[]>([]);
  const [isAvailable, setIsAvailable] = useState(false);
  const [routeOrder, setRouteOrder] = useState<string[]>([]);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const loadJobs = useCallback(() => {
    bookingApi.list().then((all) => {
      setJobs(all.filter((b) => ['ASSIGNED', 'EN_ROUTE', 'IN_PROGRESS'].includes(b.status)));
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadJobs();
    }, [loadJobs])
  );

  // Broadcast live location every 20s while the screen is active so the AI
  // routing service and customer tracking map both stay current.
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const broadcastLocation = async () => {
        const pos = await Location.getCurrentPositionAsync({});
        technicianApi.updateLocation(pos.coords.latitude, pos.coords.longitude).catch(() => undefined);
        getSocket(SOCKET_URL).emit('technician:location', {
          bookingId: jobs[0]?.id,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      };

      broadcastLocation();
      interval = setInterval(broadcastLocation, 20000);
    })();

    return () => clearInterval(interval);
  }, [jobs]);

  const toggleAvailability = async (value: boolean) => {
    setIsAvailable(value);
    await technicianApi.setAvailability(value).catch(() => setIsAvailable(!value));
  };

  const loadOptimizedRoute = async () => {
    setLoadingRoute(true);
    try {
      const result = await technicianApi.getTodayRoute();
      setRouteOrder(result.orderedBookingIds);
    } finally {
      setLoadingRoute(false);
    }
  };

  const orderedJobs =
    routeOrder.length > 0
      ? routeOrder.map((id) => jobs.find((j) => j.id === id)).filter((j): j is Booking => Boolean(j))
      : jobs;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t('technician.jobs')}</Text>
        <LanguageSwitcher />
      </View>

      <View style={styles.availabilityRow}>
        <Text style={styles.availabilityLabel}>{isAvailable ? t('technician.available') : t('technician.unavailable')}</Text>
        <Switch value={isAvailable} onValueChange={toggleAvailability} />
      </View>

      <Pressable style={styles.routeButton} onPress={loadOptimizedRoute} disabled={loadingRoute || jobs.length === 0}>
        {loadingRoute ? <ActivityIndicator color="#fff" /> : <Text style={styles.routeButtonText}>{t('technician.todayRoute')}</Text>}
      </Pressable>

      <FlatList
        data={orderedJobs}
        keyExtractor={(j) => j.id}
        contentContainerStyle={{ paddingTop: 12 }}
        renderItem={({ item, index }) => (
          <Pressable style={styles.card} onPress={() => navigation.navigate('JobDetail', { bookingId: item.id })}>
            {routeOrder.length > 0 && <Text style={styles.stopNumber}>Stop {index + 1}</Text>}
            <Text style={styles.cardAddress}>{item.address}</Text>
            <Text style={styles.cardMeta}>
              {item.vehicleType} · {item.status} · {item.currency} {item.price}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: '#0B5E59' },
  availabilityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, padding: 14, backgroundColor: '#f7f7f7', borderRadius: 12 },
  availabilityLabel: { fontSize: 16, fontWeight: '600' },
  routeButton: { backgroundColor: '#0B5E59', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 16 },
  routeButtonText: { color: '#fff', fontWeight: '700' },
  card: { padding: 16, borderRadius: 12, backgroundColor: '#f7f7f7', marginBottom: 12 },
  stopNumber: { fontSize: 12, fontWeight: '700', color: '#E07A3F', marginBottom: 4 },
  cardAddress: { fontSize: 16, fontWeight: '700' },
  cardMeta: { fontSize: 13, color: '#666', marginTop: 4 },
});
