import React from 'react';
import { Stack } from 'expo-router';
import AddReviewScreen from '../app/screens/AddReviewScreen';

export default function AddReview() {
  return (
    <>
      <Stack.Screen options={{ 
        headerShown: false,
        title: 'Aggiungi Recensione'
      }} />
      <AddReviewScreen />
    </>
  );
} 