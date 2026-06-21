import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { technicianApi } from '@zerodrop/shared';

interface EarningRow {
  id: string;
  amount: string | number;
  payoutStatus: string;
  createdAt: string;
}

export default function EarningsScreen() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState<{ total: number; pending: number; jobsCompleted: number } | null>(null);
  const [history, setHistory] = useState<EarningRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      technicianApi.getEarnings().then((data) => {
        setSummary({ total: data.total, pending: data.pending, jobsCompleted: data.jobsCompleted });
        setHistory(data.history);
      });
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('technician.earnings')}</Text>

      {summary && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>${summary.total.toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>${summary.pending.toFixed(2)}</Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{summary.jobsCompleted}</Text>
            <Text style={styles.summaryLabel}>Jobs</Text>
          </View>
        </View>
      )}

      <FlatList
        data={history}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingTop: 16 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowAmount}>${Number(item.amount).toFixed(2)}</Text>
            <Text style={styles.rowStatus}>{item.payoutStatus}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '800', color: '#0B5E59', marginBottom: 16 },
  summaryCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f7f7f7', borderRadius: 12, padding: 20 },
  summaryItem: { alignItems: 'center' },
  summaryValue: { fontSize: 20, fontWeight: '800', color: '#0B5E59' },
  summaryLabel: { fontSize: 12, color: '#888', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowAmount: { fontSize: 16, fontWeight: '700' },
  rowStatus: { fontSize: 13, color: '#888' },
});
