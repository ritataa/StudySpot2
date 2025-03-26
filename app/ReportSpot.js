import React from 'react';
import { Stack } from 'expo-router';
import ReportSpotScreen from '../app/screens/ReportSpotScreen';

export default function ReportSpot() {
  return (
    <>
      <Stack.Screen options={{ 
        headerShown: false
      }} />
      <ReportSpotScreen />
    </>
  );
} 