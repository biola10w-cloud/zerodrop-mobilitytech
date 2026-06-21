import React, { useEffect, useState } from 'react';
import { View, Text, Modal, FlatList, Pressable, StyleSheet } from 'react-native';
import { cityApi, useAppStore, type City } from '@zerodrop/shared';
import { useTranslation } from 'react-i18next';

export default function CitySwitcher() {
  const { t } = useTranslation();
  const { selectedCity, setSelectedCity, selectedCountry } = useAppStore();
  const [cities, setCities] = useState<City[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    cityApi
      .list()
      .then((all) => setCities(selectedCountry ? all.filter((c) => c.countryCode === selectedCountry.code) : all))
      .catch(() => undefined);
  }, [selectedCountry]);

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setVisible(true)}>
        <Text style={styles.triggerText}>{selectedCity?.name ?? t('common.selectCity')}</Text>
      </Pressable>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.title}>{t('common.selectCity')}</Text>
            <FlatList
              data={cities}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.row}
                  onPress={() => {
                    setSelectedCity(item);
                    setVisible(false);
                  }}
                >
                  <Text style={styles.rowText}>{item.name}</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { paddingHorizontal: 12, paddingVertical: 6 },
  triggerText: { fontWeight: '600', color: '#0B5E59' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: 'white', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, maxHeight: '60%' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowText: { fontSize: 16 },
});
