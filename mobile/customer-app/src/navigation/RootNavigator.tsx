import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore, useAppStore } from '@zerodrop/shared';

import CountrySelectScreen from '../screens/onboarding/CountrySelectScreen';
import CitySelectScreen from '../screens/onboarding/CitySelectScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import BookingTrackingScreen from '../screens/BookingTrackingScreen';
import ChatScreen from '../screens/ChatScreen';
import HistoryScreen from '../screens/HistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import type { OnboardingStackParamList, AuthStackParamList, AppStackParamList } from './types';

const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator screenOptions={{ headerShown: false }}>
      <OnboardingStack.Screen name="CountrySelect" component={CountrySelectScreen} />
      <OnboardingStack.Screen name="CitySelect" component={CitySelectScreen} options={{ headerShown: true, title: '' }} />
    </OnboardingStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function AppNavigator() {
  return (
    <AppStack.Navigator>
      <AppStack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <AppStack.Screen name="BookingTracking" component={BookingTrackingScreen} options={{ title: '' }} />
      <AppStack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
      <AppStack.Screen name="History" component={HistoryScreen} options={{ headerShown: false }} />
      <AppStack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </AppStack.Navigator>
  );
}

export default function RootNavigator() {
  const user = useAuthStore((s) => s.user);
  const hasOnboarded = useAppStore((s) => s.hasOnboarded);

  return (
    <NavigationContainer>
      {!hasOnboarded ? <OnboardingNavigator /> : user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
