import React from 'react';
import { SafeAreaView, View, StyleSheet, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Platform, StatusBar as RNStatusBar } from 'react-native';

const { width } = Dimensions.get('window');
const isSmallDevice = width < 375;

export default function AppContainer({ children, style }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={[styles.container, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5E6D3',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    paddingHorizontal: isSmallDevice ? 16 : 24,
    paddingTop: 20,
    paddingBottom: 30,
  
    // Aggiungi queste due linee:
    alignItems: 'center', // centra orizzontalmente i contenuti se hanno larghezza fissa
  }
}); 