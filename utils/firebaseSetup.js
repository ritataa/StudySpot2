// utils/firebaseSetup.ts

import { initializeApp } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
import { getReactNativePersistence } from 'firebase/auth/react-native';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: "AIzaSyA5o93lrR0SSh2S2ATKC4aGJY0Uivw8bTg",
    authDomain: "study-radar-79384.firebaseapp.com",
    projectId: "study-radar-79384",
    storageBucket: "study-radar-79384.appspot.com",
    messagingSenderId: "1086424131583",
    appId: "1:1086424131583:ios:adf2a393cc12dc605469ca"
  };

// Inizializza l'app Firebase
const app = initializeApp(firebaseConfig);

// Inizializza l'Auth con persistenza su AsyncStorage
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Inizializza Firestore
const firestore = getFirestore(app);

// Inizializza Storage
const storage = getStorage(app);

export { app, auth, firestore, storage };