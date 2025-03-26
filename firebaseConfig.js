import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyA5o93lrR0SSh2S2ATKC4aGJY0Uivw8bTg",
  authDomain: "study-radar-79384.firebaseapp.com",
  projectId: "study-radar-79384",
  storageBucket: "study-radar-79384.appspot.com",
  messagingSenderId: "1086424131583",
  appId: "1:1086424131583:ios:adf2a393cc12dc605469ca"
};

// Inizializza Firebase
const app = initializeApp(firebaseConfig);

// Inizializza Auth con persistenza AsyncStorage
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

const firestore = getFirestore(app);

export { app, auth, firestore }; 