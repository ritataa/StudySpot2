// utils/firebaseSetup.ts

import { initializeApp } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Queste sono le tue nuove chiavi che hai appena trovato!
const firebaseConfig = {
  apiKey: "AIzaSyCX-UWDQgNtPLTAj0E5xUCTo3IJ1cWfgQs",
  authDomain: "studyspot-2616b-d4505.firebaseapp.com",
  projectId: "studyspot-2616b-d4505",
  storageBucket: "studyspot-2616b-d4505.firebasestorage.app",
  messagingSenderId: "123223622521",
  appId: "1:123223622521:web:dabc3ee35b2345908b65a8",
  measurementId: "G-NPVD2XTCB7"
};

// Inizializziamo l'app
const app = initializeApp(firebaseConfig);

// Configurazione dell'autenticazione
const auth = initializeAuth(app);

const firestore = getFirestore(app);
const storage = getStorage(app);

export { auth, firestore, storage };