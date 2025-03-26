import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image, Dimensions, Alert } from 'react-native';
import { router } from 'expo-router';
import AppContainer from '../components/AppContainer';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { makeRedirectUri } from 'expo-auth-session';
import { Ionicons } from '@expo/vector-icons';
import FirebaseService from '../utils/FirebaseService';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth } from '../utils/firebaseSetup';

// Necessario per completare il flusso di autenticazione web
WebBrowser.maybeCompleteAuthSession();

const { width, height } = Dimensions.get('window');
const buttonWidth = width * 0.85; // 85% della larghezza dello schermo

export default function LoginScreen() {
  const [loading, setLoading] = useState(false);
  
  // Log per debug dell'URI di redirect
  console.log("Redirect URI:", makeRedirectUri({
    scheme: 'studyspot',
    path: 'redirect'
  }));

  // Configura l'autenticazione Google
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: '1086424131583-e9htaahm0c7gjc6jlg9tgb40e0aqtngr.apps.googleusercontent.com',
    iosClientId: '1086424131583-e9htaahm0c7gjc6jlg9tgb40e0aqtngr.apps.googleusercontent.com',
    androidClientId: '1086424131583-e9htaahm0c7gjc6jlg9tgb40e0aqtngr.apps.googleusercontent.com',
    webClientId: '1086424131583-e9htaahm0c7gjc6jlg9tgb40e0aqtngr.apps.googleusercontent.com',
    redirectUri: makeRedirectUri({
      scheme: 'studyspot',
      path: 'redirect'
    }),
    scopes: ['profile', 'email']
  });

  useEffect(() => {
    if (response?.type === 'success') {
      setLoading(true);
      // Ottieni il token di accesso dai parametri della risposta
      const { id_token } = response.params;
      
      // Autenticazione con Firebase
      const credential = GoogleAuthProvider.credential(id_token);
      signInWithCredential(auth, credential)
        .then(() => {
          console.log('Login con Google completato con successo');
          router.replace('/(tabs)');
        })
        .catch(error => {
          console.error('Errore durante il login con Google:', error);
          Alert.alert('Errore', 'Non è stato possibile completare il login con Google');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [response]);

  // Funzione per gestire il login con Google
  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      await promptAsync();
    } catch (error) {
      console.error('Errore durante l\'avvio del login con Google:', error);
      Alert.alert('Errore', 'Non è stato possibile avviare il login con Google');
      setLoading(false);
    }
  };

  return (
    <AppContainer style={{}}>
      <View style={styles.logoContainer}>
        <Image 
          source={require('../assets/logo-placeholder.png')} 
          style={styles.logo}
        />
        <Text style={styles.appName}>StudySpot</Text>
        <Text style={styles.tagline}>Trova il posto perfetto per studiare</Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable 
          style={styles.googleButton} 
          onPress={handleGoogleLogin}
          disabled={loading}
        >
          {loading ? (
            <Text style={styles.buttonText}>Caricamento...</Text>
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color="white" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>Continua con Google</Text>
            </>
          )}
        </Pressable>
        
        <Pressable 
          style={styles.loginButton} 
          onPress={() => router.push('/login-form')}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Accedi con il tuo account</Text>
        </Pressable>
        
        <Pressable 
          style={styles.registerButton} 
          onPress={() => router.push('/register')}
          disabled={loading}
        >
          <Text style={styles.registerText}>Registrati</Text>
        </Pressable>
      </View>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    alignItems: 'center',
    marginTop: height * 0.1, // 10% dell'altezza dello schermo
    marginBottom: height * 0.08 // 8% dell'altezza dello schermo
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4A5568',
    marginBottom: 8,
    textAlign: 'center'
  },
  tagline: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center'
  },
  buttonContainer: {
    alignItems: 'center',
    width: '100%'
  },
  googleButton: {
    backgroundColor: '#DB4437',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginBottom: 16,
    width: buttonWidth,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  buttonIcon: {
    marginRight: 10
  },
  loginButton: {
    backgroundColor: '#4A5568',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginBottom: 16,
    width: buttonWidth,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  registerButton: {
    borderWidth: 2,
    borderColor: '#4A5568',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    marginBottom: 16,
    width: buttonWidth
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600'
  },
  registerText: {
    color: '#4A5568',
    fontSize: 16,
    fontWeight: '600'
  }
});