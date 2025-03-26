import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  FlatList, 
  StyleSheet, 
  SafeAreaView, 
  Text, 
  TouchableOpacity, 
  ActivityIndicator,
  Animated,
  RefreshControl,
  Dimensions
} from 'react-native';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../../utils/firebaseSetup';
import SpotCard from '../../components/SpotCard';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter } from 'expo-router';
import FirebaseService from '../../utils/FirebaseService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

// Componente separato per ogni elemento della lista con animazione
const AnimatedSpotItem = React.memo(({ item, index, onPress }) => {
  const cardAnimation = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    const cardDelay = 100 + (index * 100);
    // Animazione con un po' di delay per ogni carta
    Animated.timing(cardAnimation, {
      toValue: 1,
      duration: 500,
      delay: cardDelay,
      useNativeDriver: true,
    }).start();
  }, [index]);
  
  return (
    <Animated.View style={{
      opacity: cardAnimation,
      transform: [
        {
          translateY: cardAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [50, 0],
          }),
        },
      ],
    }}>
      <TouchableOpacity
        style={styles.cardContainer}
        onPress={() => onPress(item)}
        activeOpacity={0.8}
      >
        <SpotCard spot={item} />
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function FavoritesScreen() {
  const router = useRouter();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Animazioni
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(50)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  // Carica i preferiti con animazione
  useEffect(() => {
    loadFavorites();
    
    // Avvia l'animazione di fade-in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      if (!auth.currentUser) {
        // Se l'utente non è loggato, mostra un array vuoto
        setFavorites([]);
        setLoading(false);
        return;
      }

      // Usa FirebaseService per recuperare gli ID dei preferiti
      const result = await FirebaseService.getUserFavorites(auth.currentUser.uid);
      
      if (!result.success || !result.data || result.data.length === 0) {
        setFavorites([]);
        setLoading(false);
        return;
      }
      
      // Carica i dati completi degli spot preferiti
      const spotPromises = result.data.map(id => FirebaseService.getSpotById(id));
      const spotResults = await Promise.all(spotPromises);
      
      // Filtra solo i risultati di successo
      const loadedSpots = spotResults
        .filter(result => result.success)
        .map(result => result.data);
      
      setFavorites(loadedSpots);
    } catch (error) {
      console.error('Errore nel caricamento dei preferiti:', error);
      setFavorites([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadFavorites();
  };

  const handleSpotPress = (spot) => {
    router.push({
      pathname: '/SpotDetailScreen',
      params: { spotId: spot.id }
    });
  };

  // Calcola le animazioni basate sullo scroll
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });

  // Componente per mostrare quando non ci sono preferiti
  const EmptyListComponent = () => (
    <Animated.View 
      style={[
        styles.emptyContainer, 
        { 
          opacity: fadeAnim,
          transform: [{ translateY }] 
        }
      ]}
    >
      <Ionicons name="heart-outline" size={80} color="#CBD5E0" />
      <Text style={styles.emptyTitle}>Nessun preferito</Text>
      <Text style={styles.emptyText}>I posti che salvi appariranno qui</Text>
      <TouchableOpacity
        style={styles.exploreButton}
        onPress={() => router.push('/')}
      >
        <LinearGradient
          colors={['#3B82F6', '#2563EB']}
          style={styles.exploreButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={styles.exploreButtonText}>Esplora spot</Text>
          <Ionicons name="arrow-forward" size={20} color="white" />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  // Funzione di rendering semplificata che delega a un componente
  const renderItem = ({ item, index }) => (
    <AnimatedSpotItem 
      item={item} 
      index={index} 
      onPress={handleSpotPress} 
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header animato */}
      <Animated.View 
        style={[
          styles.header,
          { opacity: headerOpacity }
        ]}
      >
        <LinearGradient
          colors={['#3B82F6', '#2563EB']}
          style={styles.headerGradient}
        />
        <Text style={styles.headerTitle}>I tuoi preferiti</Text>
      </Animated.View>
      
      {/* Intestazione normale */}
      <View style={styles.contentHeader}>
        <Text style={styles.title}>I tuoi preferiti</Text>
        <Text style={styles.subtitle}>
          {favorites.length === 0
            ? 'Salva i tuoi spot preferiti'
            : `${favorites.length} spot ${favorites.length === 1 ? 'salvato' : 'salvati'}`
          }
        </Text>
      </View>
      
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Caricamento preferiti...</Text>
        </View>
      ) : (
        <Animated.FlatList
          data={favorites}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={EmptyListComponent}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#3B82F6"
              colors={['#3B82F6']}
              title="Aggiornamento..."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAFC',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    zIndex: 10,
  },
  headerGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginTop: 60,
  },
  contentHeader: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
    marginBottom: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 10,
    minHeight: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  loadingText: {
    fontSize: 16,
    color: '#4A5568',
    marginTop: 16,
    fontWeight: '500',
  },
  cardContainer: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4A5568',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    marginBottom: 24,
  },
  exploreButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  exploreButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  exploreButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 8,
  },
}); 