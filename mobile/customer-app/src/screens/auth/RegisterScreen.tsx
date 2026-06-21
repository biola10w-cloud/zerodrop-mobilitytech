import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { authApi, useAuthStore, useAppStore } from '@zerodrop/shared';
import type { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const setSession = useAuthStore((s) => s.setSession);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const languageCode = useAppStore((s) => s.languageCode);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    try {
      const { user, accessToken, refreshToken } = await authApi.register({
        fullName,
        email,
        password,
        role: 'CUSTOMER',
        cityId: selectedCity?.id,
        languageCode,
      });
      await setSession(user, { accessToken, refreshToken });
    } catch (err) {
      Alert.alert(t('auth.register'), 'Could not create your account. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('auth.register')}</Text>

      <TextInput style={styles.input} placeholder={t('auth.fullName') ?? 'Full name'} value={fullName} onChangeText={setFullName} />
      <TextInput
        style={styles.input}
        placeholder={t('auth.email') ?? 'Email'}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput style={styles.input} placeholder={t('auth.password') ?? 'Password'} secureTextEntry value={password} onChangeText={setPassword} />

      <Pressable style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('auth.register')}</Text>}
      </Pressable>

      <Pressable onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>{t('auth.haveAccount')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: '800', color: '#0B5E59', marginBottom: 32, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 12, fontSize: 16 },
  button: { backgroundColor: '#0B5E59', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { color: '#0B5E59', textAlign: 'center', marginTop: 20 },
});
