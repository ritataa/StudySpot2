// app/index.js
import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../utils/AuthContext';
import { router } from 'expo-router';

export default function Home() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/login');     // Se non loggato => login
      } else {
        router.replace('/(tabs)');   // Se loggato => tab
      }
    }
  }, [user, loading]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large"/>
      </View>
    );
  }

  // Se non è loading, e stiamo per fare un redirect,
  // mostro uno schermo vuoto un attimo
  return <View style={{ flex: 1 }} />;
}