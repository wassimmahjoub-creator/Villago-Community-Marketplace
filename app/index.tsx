import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';

export default function IndexRedirect() {
  const { isAuthenticated, isOnboarded, isLoading } = useApp();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace('/welcome');
      } else if (!isOnboarded) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [isLoading, isAuthenticated, isOnboarded]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
});
