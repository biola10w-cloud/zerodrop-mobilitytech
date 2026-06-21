import React, { useState } from 'react';
import { View, Text, Modal, FlatList, Pressable, StyleSheet } from 'react-native';
import { useAppStore, SUPPORTED_LANGUAGES, i18n } from '@zerodrop/shared';
import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const { languageCode, setLanguageCode } = useAppStore();
  const [visible, setVisible] = useState(false);

  const current = SUPPORTED_LANGUAGES.find((l) => l.code === languageCode);

  const select = async (code: string) => {
    await setLanguageCode(code);
    await i18n.changeLanguage(code);
    setVisible(false);
  };

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setVisible(true)}>
        <Text style={styles.triggerText}>{current?.name ?? t('common.selectLanguage')}</Text>
      </Pressable>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.title}>{t('common.selectLanguage')}</Text>
            <FlatList
              data={SUPPORTED_LANGUAGES}
              keyExtractor={(l) => l.code}
              renderItem={({ item }) => (
                <Pressable style={styles.row} onPress={() => select(item.code)}>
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
