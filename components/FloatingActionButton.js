import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Dimensions } from 'react-native';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');
const FAB_RIGHT_OFFSET = Math.max((width - 500) / 2, 20); // Allinea con il contenuto

// Versione semplificata SENZA animazioni per risolvere l'errore __nodeId
export default function FloatingActionButton() {
  return (
    <View style={styles.fabContainer}>
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/AddSpotScreen')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    bottom: 30,
    right: FAB_RIGHT_OFFSET, // Allineamento dinamico
    zIndex: 999
  },
  fab: {
    backgroundColor: '#4A5568',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  fabText: {
    fontSize: 24,
    color: 'white',
    textAlign: 'center'
  }
}); 