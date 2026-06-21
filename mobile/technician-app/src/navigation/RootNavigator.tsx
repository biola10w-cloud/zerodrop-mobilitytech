import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore, useAppStore } from '@zerodrop/shared';

import CountrySelectScreen from '../screens/onboarding/CountrySelectScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import JobListScreen from '../screens/JobListScreen';
import JobDetailScreen from '../screens/JobDetailScreen';
import EarningsScreen from '../screens/EarningsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import type { OnboardingStackParamList, AuthStackParamList, AppStackParamList } from './types';

const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator screenOptions={{ headerShown: false }}>
      <OnboardingStack.Screen name="CountrySelect" component={CountrySelectScreen} />
    </OnboardingStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
    </AuthStack.Navigator>
  );
}

function AppNavigator() {
  return (
    <AppStack.Navigator>
      <AppStack.Screen name="JobList" component={JobListScreen} options={{ headerShown: false }} />
      <AppStack.Screen name="JobDetail" component={JobDetailScreen} options={{ title: 'Job' }} />
      <AppStack.Screen name="Earnings" component={EarningsScreen} options={{ headerShown: false }} />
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
