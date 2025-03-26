import React, { useEffect, useState, useRef } from 'react';
import { useRouter, Stack } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  Platform,
  StatusBar as RNStatusBar,
  Easing,
  RefreshControl,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import FloatingActionButton from '../../components/FloatingActionButton';
import { Ionicons } from '@expo/vector-icons';
import FirebaseService from '../../utils/FirebaseService';
import * as Location from 'expo-location';
import { getDistance } from 'geolib';
import { auth } from '../../utils/firebaseSetup';

// Per la gestione degli eventi globali
if (!global.EventEmitter) {
  const { EventEmitter } = require('events');
  global.EventEmitter = new EventEmitter();
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;

// Definisci le caratteristiche disponibili per il filtro
const AMENITIES = [
  { id: 'wifi', name: 'Wi-Fi', icon: 'wifi' },
  { id: 'power', name: 'Prese', icon: 'flash' },
  { id: 'quiet', name: 'Silenzioso', icon: 'volume-mute' },
  { id: 'indoor', name: 'Indoor', icon: 'home' },
  { id: 'outdoor', name: 'Outdoor', icon: 'sunny' },
  { id: 'coffee', name: 'Caffè', icon: 'cafe' },
  { id: 'free', name: 'Gratuito', icon: 'pricetag' },
  { id: '24h', name: '24h', icon: 'time' },
  { id: 'groups', name: 'Gruppi', icon: 'people' },
];

// Modifica la sezione delle categorie con i nuovi filtri
const MAIN_FILTERS = [
  { id: 'all', name: 'Tutti', icon: 'grid' },
  { id: 'wifi', name: 'Wi-Fi', icon: 'wifi' },
  { id: 'power', name: 'Prese', icon: 'flash' },
  { id: 'free', name: 'Gratuito', icon: 'pricetag' },
  { id: 'rating3plus', name: '3+ ★', icon: 'star-half' },
  { id: 'rating4plus', name: '4+ ★', icon: 'star' },
  { id: 'rating5', name: '5 ★', icon: 'star' },
];

// Componente sicuro per i filtri
const FilterItem = ({ item, isActive, onPress }) => (
  <TouchableOpacity
    style={[
      styles.categoryItem,
      isActive && styles.categoryItemActive
    ]}
    onPress={onPress}
  >
    {isActive ? (
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        style={styles.categoryGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    ) : null}
    <Ionicons 
      name={item.icon} 
      size={20} 
      color={isActive ? '#FFF' : '#4A5568'} 
    />
    <Text 
      style={[
        styles.categoryText,
        isActive && styles.categoryTextActive
      ]}
    >
      {item.name || ''}
    </Text>
  </TouchableOpacity>
);

// Componente sicuro per "Altro" filtri
const MoreFiltersButton = ({ onPress }) => (
  <TouchableOpacity
    style={styles.moreFiltersButton}
    onPress={onPress}
  >
    <Ionicons name="options" size={20} color="#4A5568" />
    <Text style={styles.moreFiltersText}>Altro</Text>
  </TouchableOpacity>
);

// Componente sicuro per i risultati della ricerca
const SearchResultItem = ({ place, onPress }) => (
  <TouchableOpacity
    style={styles.searchResultItem}
    onPress={onPress}
  >
    <Ionicons name="location-outline" size={18} color="#3B82F6" />
    <Text style={styles.searchResultText} numberOfLines={1}>
      {place.display_name || ''}
    </Text>
  </TouchableOpacity>
);

// Componente per la renderizzazione sicura dei tag
const SafeTagItem = ({ tag, isCount }) => (
  <View style={styles.tag}>
    <Text style={styles.tagText}>
      {isCount ? `+${tag}` : (tag || '')}
    </Text>
  </View>
);

// Componente sicuro per le amenities nel modal
const AmenityItem = ({ amenity, isSelected, onPress }) => (
  <TouchableOpacity
    key={amenity.id}
    style={[
      styles.amenityItem,
      isSelected && styles.amenityItemActive
    ]}
    onPress={onPress}
  >
    {isSelected && (
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        style={styles.amenityGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    )}
    <Ionicons 
      name={amenity.icon} 
      size={20} 
      color={isSelected ? '#FFF' : '#4A5568'} 
    />
    <Text 
      style={[
        styles.amenityText,
        isSelected && styles.amenityTextActive
      ]}
    >
      {amenity.name || ''}
    </Text>
  </TouchableOpacity>
);

export default function HomeScreen() {
  const router = useRouter();
  const [spots, setSpots] = useState([]);
  const [filteredSpots, setFilteredSpots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState([]);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [userLocation, setUserLocation] = useState(null);
  const [searchLocation, setSearchLocation] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const logoutModalAnimation = useRef(new Animated.Value(0)).current;
  
  // Animazioni aggiuntive
  const bounceAnimation = useRef(new Animated.Value(0)).current;
  const fadeInAnimation = useRef(new Animated.Value(0)).current;
  const cardScaleAnimation = useRef(new Animated.Value(0.97)).current;

  // Avvia animazioni all'inizio
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeInAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(cardScaleAnimation, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Funzione per animare la selezione dei filtri
  const animateFilter = () => {
    Animated.sequence([
      Animated.timing(bounceAnimation, {
        toValue: 1,
        duration: 150,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(bounceAnimation, {
        toValue: 0,
        duration: 150,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Versione animata del toggleFilter
  const toggleFilterAnimated = (filterId) => {
    animateFilter();
    toggleFilter(filterId);
  };

  // Chiedi permesso per la localizzazione all'avvio
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({});
          const userPos = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          };
          setUserLocation(userPos);
          
          // Traduci coordinate in indirizzo (reverse geocoding)
          try {
            const addresses = await Location.reverseGeocodeAsync(userPos);
            
            if (addresses && addresses.length > 0) {
              const address = addresses[0];
              setSearchLocation(`${address.street || ''}, ${address.city || ''}`);
            } else {
              setSearchLocation('Posizione attuale');
            }
          } catch (err) {
            console.error('Errore nel reverse geocoding:', err);
            setSearchLocation('Posizione attuale');
          }
        }
      } catch (error) {
        console.error('Errore nella richiesta della posizione:', error);
      }
    })();
  }, []);
  
  const loadSpots = async () => {
    try {
      const result = await FirebaseService.getSpots();
      if (result.success) {
        setSpots(result.data);
        
        // Se abbiamo la posizione utente, calcola distanze
        if (userLocation) {
          calculateDistances(result.data, userLocation);
        } else {
          // Altrimenti mostra tutti gli spot senza calcolare distanze
          setFilteredSpots(result.data);
          setLoading(false);
        }
      } else {
        console.error('Errore: FirebaseService.getSpots() ha ritornato success: false');
        setFilteredSpots([]);
        setLoading(false);
      }
    } catch (error) {
      console.error('Errore nel caricamento degli spot:', error);
      setFilteredSpots([]);
      setLoading(false);
    }
  };

  // Effetto per caricare gli spot quando cambia la posizione dell'utente
  useEffect(() => {
    if (spots.length === 0) {
      loadSpots();
    } else if (userLocation) {
      calculateDistances(spots, userLocation);
    } else {
      setLoading(false);
    }
  }, [userLocation]);

  // Effetto per gestire gli eventi di aggiunta di un nuovo spot
  useEffect(() => {
    // Funzione handler per quando viene aggiunto un nuovo spot
    const handleSpotAdded = (newSpot) => {
      console.log("Evento spotAdded ricevuto, ricaricamento degli spot...");
      // Ricarica gli spot dal database
      loadSpots();
    };

    // Registra l'evento di aggiunta di un nuovo spot
    if (global.EventEmitter) {
      global.EventEmitter.addListener('spotAdded', handleSpotAdded);
    }

    // Pulizia dell'event listener
    return () => {
      if (global.EventEmitter) {
        global.EventEmitter.removeListener('spotAdded', handleSpotAdded);
      }
    };
  }, []);
  
  // Funzione per calcolare le distanze tra gli spot e un punto
  const calculateDistances = (spotsArray, location) => {
    try {
      if (!spotsArray || spotsArray.length === 0) {
        setLoading(false);
        return;
      }
      
      console.log("Posizione utente:", location);
      console.log("Totale spot da elaborare:", spotsArray.length);
      
      const spotsWithDist = spotsArray.map(spot => {
        // Assicurati che ogni spot abbia coordinate valide
        if (spot.coordinates && spot.coordinates.latitude && spot.coordinates.longitude) {
          // Log per debug - verifica formato delle coordinate
          console.log(`Spot ${spot.id || 'nuovo'} - Coordinate:`, {
            lat: typeof spot.coordinates.latitude, 
            lng: typeof spot.coordinates.longitude,
            valLat: spot.coordinates.latitude,
            valLng: spot.coordinates.longitude
          });
          
          try {
            // Assicurati che le coordinate siano numeri
            const spotCoords = {
              latitude: parseFloat(spot.coordinates.latitude),
              longitude: parseFloat(spot.coordinates.longitude)
            };
            
            const userCoords = {
              latitude: parseFloat(location.latitude),
              longitude: parseFloat(location.longitude)
            };
            
            const distance = getDistance(userCoords, spotCoords);
            
            // Converti distanza da metri a chilometri
            const distanceInKm = distance / 1000;
            
            return {
              ...spot,
              distance: distanceInKm,
              distanceText: `${distanceInKm.toFixed(1)} km`
            };
          } catch (err) {
            console.error('Errore nel calcolo della distanza:', err, 'per spot:', spot.id);
            return { ...spot, distance: 9999, distanceText: 'N/D' };
          }
        } else {
          console.warn('Spot senza coordinate valide:', spot.id, spot.coordinates);
          return { ...spot, distance: 9999, distanceText: 'N/D' };
        }
      });
      
      // Ordina per distanza crescente ma mostra TUTTI gli spot
      const sortedSpots = [...spotsWithDist].sort((a, b) => a.distance - b.distance);
      
/*       // Aggiungi uno spot di esempio nella posizione dell'utente se non ci sono spot vicini (entro 30 km)
      const nearbySpots = sortedSpots.filter(spot => spot.distance <= 30);
      
      if (nearbySpots.length === 0 && userLocation) {
        // Creiamo uno spot di esempio nella posizione dell'utente
        const exampleSpot = {
          id: 'example-spot',
          name: 'Il tuo posto qui',
          location: 'La tua posizione attuale',
          description: 'Spot di esempio mostrato nella tua posizione',
          coordinates: {
            latitude: userLocation.latitude,
            longitude: userLocation.longitude
          },
          distance: 0,
          distanceText: '0.0 km',
          tags: ['esempio'],
          imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?ixlib=rb-1.2.1&auto=format&fit=crop&w=1352&q=80'
        };
        
        sortedSpots.unshift(exampleSpot);
      } */
      
      setFilteredSpots(sortedSpots);
      setLoading(false);
    } catch (error) {
      console.error('Errore generale in calculateDistances:', error);
      setFilteredSpots(spots);
      setLoading(false);
    }
  };
  
  // Funzione per cercare luoghi tramite Nominatim (servizio gratuito di OpenStreetMap)
  const searchPlaces = async (query) => {
    if (query.length < 3) return;
    
    setIsSearching(true);
    
    try {
      // Prova a usare l'API Nominatim (richiede connessione Internet)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=it`,
        {
          headers: {
            'Accept-Language': 'it',
            'User-Agent': 'StudySpot-App'
          }
        }
      );
      
      const data = await response.json();
      setSearchResults(data);
      setShowSearchResults(true);
    } catch (error) {
      console.error('Errore nella ricerca luoghi:', error);
      
      // Soluzione alternativa: usa dati mock per località in Italia quando la connessione fallisce
      const mockLocations = [
        {
          lat: "42.3498",
          lon: "13.3995",
          display_name: "L'Aquila, AQ, Abruzzo, Italia"
        },
        {
          lat: "41.9028",
          lon: "12.4964",
          display_name: "Roma, RM, Lazio, Italia"
        },
        {
          lat: "45.4642",
          lon: "9.1900",
          display_name: "Milano, MI, Lombardia, Italia"
        },
        {
          lat: "40.8518",
          lon: "14.2681",
          display_name: "Napoli, NA, Campania, Italia"
        },
        {
          lat: "43.7696",
          lon: "11.2558",
          display_name: "Firenze, FI, Toscana, Italia"
        },
        {
          lat: "45.0703",
          lon: "7.6869",
          display_name: "Torino, TO, Piemonte, Italia"
        },
        {
          lat: "44.4056",
          lon: "8.9463",
          display_name: "Genova, GE, Liguria, Italia"
        },
        {
          lat: "45.4384",
          lon: "12.3319",
          display_name: "Venezia, VE, Veneto, Italia"
        }
      ];
      
      // Filtra i risultati in base alla query
      const filteredLocations = mockLocations.filter(
        loc => loc.display_name.toLowerCase().includes(query.toLowerCase())
      );
      
      setSearchResults(filteredLocations);
      setShowSearchResults(filteredLocations.length > 0);
    } finally {
      setIsSearching(false);
    }
  };
  
  // Funzione per selezionare un luogo dai risultati di ricerca
  const selectPlace = (place) => {
    const location = {
      latitude: parseFloat(place.lat),
      longitude: parseFloat(place.lon)
    };
    
    setUserLocation(location);
    setSearchLocation(place.display_name);
    setShowSearchResults(false);
    
    // Calcola le distanze
    calculateDistances(spots, location);
  };
  
  // Funzione per usare la posizione attuale
  const useCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        alert('Permesso di accesso alla posizione negato');
        return;
      }
      
      const location = await Location.getCurrentPositionAsync({});
      const currentLocation = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      };
      
      setUserLocation(currentLocation);
      
      // Traduci coordinate in indirizzo (reverse geocoding)
      try {
        const addresses = await Location.reverseGeocodeAsync(currentLocation);
        
        if (addresses && addresses.length > 0) {
          const address = addresses[0];
          setSearchLocation(`${address.street || ''}, ${address.city || ''}`);
        } else {
          setSearchLocation('Posizione attuale');
        }
      } catch (err) {
        console.error('Errore nel reverse geocoding:', err);
        setSearchLocation('Posizione attuale');
      }
      
      // Calcola distanze dagli spot
      calculateDistances(spots, currentLocation);
      
      setShowSearchResults(false);
    } catch (error) {
      console.error('Errore nel recupero della posizione:', error);
    }
  };

  // Modifica l'effect per la ricerca, considerando solo i filtri e non la ricerca testuale
  useEffect(() => {
    if (spots.length === 0) return;
    
    // Se non abbiamo calcolato ancora le distanze, non filtrare
    let results = filteredSpots.length > 0 ? filteredSpots : spots;
    
    // Se è selezionata una categoria specifica (che non sia 'all')
    if (selectedCategory !== 'all') {
      results = results.filter(spot => spot.category === selectedCategory);
    }
    
    // Applica filtri per caratteristiche selezionate
    if (selectedFilters.length > 0) {
      results = results.filter(spot => {
        // Gestione dei filtri per punteggio
        const ratingFilters = selectedFilters.filter(f => 
          f === 'rating3plus' || f === 'rating4plus' || f === 'rating5'
        );
        
        const featureFilters = selectedFilters.filter(f => 
          f !== 'rating3plus' && f !== 'rating4plus' && f !== 'rating5'
        );
        
        // Verifica se soddisfa i filtri di punteggio
        let passesRatingFilter = true;
        if (ratingFilters.length > 0) {
          passesRatingFilter = ratingFilters.some(filter => {
            const rating = spot.rating || 0;
            if (filter === 'rating3plus') return rating >= 3;
            if (filter === 'rating4plus') return rating >= 4;
            if (filter === 'rating5') return rating >= 5;
            return false;
          });
        }
        
        // Verifica se soddisfa i filtri di caratteristiche
        let passesFeatureFilter = true;
        if (featureFilters.length > 0) {
          if (spot.features || spot.tags) {
            const spotFeatures = [...(spot.features || []), ...(spot.tags || [])];
            passesFeatureFilter = featureFilters.every(filter => 
              spotFeatures.some(feature => 
                feature && feature.toLowerCase && feature.toLowerCase() === filter.toLowerCase()
              )
            );
          } else {
            passesFeatureFilter = false;
          }
        }
        
        return passesRatingFilter && passesFeatureFilter;
      });
    }
    
    // Se già abbiamo calcolato le distanze, mantieni l'ordinamento per distanza
    if (results.some(spot => spot.distance !== undefined)) {
      results.sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
    }
    
    setFilteredSpots(results);
  }, [selectedCategory, selectedFilters, spots]);

  // Funzione per gestire la selezione dei filtri
  const toggleFilter = (filterId) => {
    setSelectedFilters(prevFilters => {
      if (prevFilters.includes(filterId)) {
        return prevFilters.filter(id => id !== filterId);
      } else {
        return [...prevFilters, filterId];
      }
    });
  };

  const handleSpotPress = (spot) => {
    router.push({
      pathname: '/SpotDetailScreen',
      params: { spotId: spot.id },
    });
  };
  
  // Animazioni per l'interfaccia
  const headerAndSearchContainer = {
    transform: [{ translateY: scrollY.interpolate({
      inputRange: [0, 100],
      outputRange: [0, -180],
      extrapolate: 'clamp',
    })}],
    opacity: scrollY.interpolate({
      inputRange: [0, 60, 90],
      outputRange: [1, 0.5, 0],
      extrapolate: 'clamp',
    })
  };

  // Gestisce il logout dell'utente
  const handleLogout = async () => {
    try {
      const result = await FirebaseService.logout();
      if (result.success) {
        router.replace('/login');
      } else {
        Alert.alert('Errore', 'Impossibile effettuare il logout. Riprova.');
      }
    } catch (error) {
      Alert.alert('Errore', 'Si è verificato un errore. Riprova più tardi.');
    }
    setShowLogoutModal(false);
  };

  // Animazione per il modal di logout
  useEffect(() => {
    Animated.timing(logoutModalAnimation, {
      toValue: showLogoutModal ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showLogoutModal]);

  const modalScale = logoutModalAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });

  const modalOpacity = logoutModalAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#3182CE" />
        <Text style={styles.loadingText}>Caricamento spot...</Text>
      </SafeAreaView>
    );
  }

  // Override renderSpotCard con versione migliorata e sicura
  const renderSpotCard = ({ item, index }) => {
    if (!item) return null;
    
    // URL immagine di fallback se non disponibile
    const imageUrl = item.imageUrl || 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
    
    // Animazione di entrata per ogni card
    const inputRange = [0, 1];
    const translateY = fadeInAnimation.interpolate({
      inputRange,
      outputRange: [50, 0],
      extrapolate: 'clamp',
    });
    
    const opacity = fadeInAnimation.interpolate({
      inputRange,
      outputRange: [0, 1],
      extrapolate: 'clamp',
    });
    
    // Aggiunge un ritardo in base all'indice
    const animationDelay = index * 100;
    
    // Assicurati che tutti i valori siano definiti
    const spotName = item.name || 'Spot senza nome';
    const spotLocation = item.location || 'Posizione non disponibile';
    const spotDistanceText = item.distanceText || '';
    const spotRating = item.rating ? item.rating.toFixed(1) : 'N/D';
    
    // Renderizza i tag in modo sicuro
    const renderTags = () => {
      if (!item.tags || !Array.isArray(item.tags) || item.tags.length === 0) {
        return null;
      }
      
      return (
        <View style={styles.tagContainer}>
          {item.tags.slice(0, 2).map((tag, tagIndex) => (
            <SafeTagItem key={`tag-${tagIndex}`} tag={tag} isCount={false} />
          ))}
          {item.tags.length > 2 && (
            <SafeTagItem key="tag-more" tag={item.tags.length - 2} isCount={true} />
          )}
        </View>
      );
    };
    
    return (
      <Animated.View
        style={{
          transform: [
            { translateY },
            { scale: cardScaleAnimation }
          ],
          opacity,
        }}
      >
        <TouchableOpacity 
          style={styles.card}
          onPress={() => handleSpotPress(item)}
          activeOpacity={0.9}
          delayPressIn={animationDelay}
        >
          <Image 
            source={{ uri: imageUrl }} 
            style={styles.cardImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.cardOverlay}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>{spotName}</Text>
            <View style={styles.cardDetails}>
              <View style={styles.cardInfoItem}>
                <Ionicons name="location" size={16} color="#FFF" />
                <Text style={styles.cardInfoText}>{spotLocation}</Text>
              </View>
              {item.distance && (
                <View style={styles.cardInfoItem}>
                  <Ionicons name="navigate" size={16} color="#FFF" />
                  <Text style={styles.cardInfoText}>{spotDistanceText}</Text>
                </View>
              )}
              <View style={styles.cardInfoItem}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.cardInfoText}>{spotRating}</Text>
              </View>
            </View>
            {renderTags()}
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Renderizza l'header con il pulsante di logout
  const renderHeader = () => {
    const headerOpacity = scrollY.interpolate({
      inputRange: [0, 100],
      outputRange: [1, 0.95],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>StudySpot</Text>
            <Text style={styles.headerSubtitle}>Trova il posto perfetto per studiare</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.logoutButton}
            onPress={() => setShowLogoutModal(true)}
          >
            <LinearGradient
              colors={['#f43f5e', '#e11d48']}
              style={styles.logoutGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="log-out-outline" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  // Modal di conferma per il logout
  const renderLogoutModal = () => {
    return (
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="none"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowLogoutModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <Animated.View 
                style={[
                  styles.logoutModalContainer,
                  {
                    opacity: modalOpacity,
                    transform: [{ scale: modalScale }]
                  }
                ]}
              >
                <View style={styles.logoutModalHeader}>
                  <Ionicons name="alert-circle-outline" size={36} color="#e11d48" />
                  <Text style={styles.logoutModalTitle}>Logout</Text>
                </View>
                
                <Text style={styles.logoutModalText}>
                  Sei sicuro di voler uscire dall'account?
                </Text>
                
                <View style={styles.logoutModalButtons}>
                  <TouchableOpacity 
                    style={styles.logoutModalCancelButton}
                    onPress={() => setShowLogoutModal(false)}
                  >
                    <Text style={styles.logoutModalCancelText}>Annulla</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.logoutModalConfirmButton}
                    onPress={handleLogout}
                  >
                    <LinearGradient
                      colors={['#f43f5e', '#e11d48']}
                      style={styles.logoutModalConfirmGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={styles.logoutModalConfirmText}>Esci</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Rimuovi definitivamente l'header di Expo Router */}
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />

      {/* Header animato con background migliorato */}
      <Animated.View style={[styles.headerContainer, headerAndSearchContainer]}>
        <LinearGradient
          colors={['#F7FAFC', '#F0F5FA']}
          style={styles.headerGradient}
        />
        {renderHeader()}
        {renderLogoutModal()}

        {/* Barra di ricerca migliorata */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Ionicons name="location" size={20} color="#3B82F6" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Cerca vicino a una posizione..."
              placeholderTextColor="#A0AEC0"
              value={searchLocation}
              onChangeText={(text) => {
                setSearchLocation(text);
                searchPlaces(text);
              }}
            />
            {isSearching ? (
              <ActivityIndicator size="small" color="#3B82F6" style={{marginRight: 10}} />
            ) : (
              searchLocation ? (
                <TouchableOpacity onPress={() => {
                  setSearchLocation('');
                  setShowSearchResults(false);
                }}>
                  <Ionicons name="close-circle" size={20} color="#A0AEC0" />
                </TouchableOpacity>
              ) : null
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.currentLocationButton}
            onPress={useCurrentLocation}
          >
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              style={styles.locationButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="locate" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
        
        {/* Risultati della ricerca migliorati */}
        {showSearchResults && searchResults.length > 0 && (
          <Animated.View 
            style={[
              styles.searchResultsContainer,
              {
                opacity: fadeInAnimation,
                transform: [{ translateY: fadeInAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0]
                })}]
              }
            ]}
          >
            {searchResults.map((place, index) => (
              <SearchResultItem
                key={index}
                place={place}
                onPress={() => selectPlace(place)}
              />
            ))}
          </Animated.View>
        )}
        
        {/* Filtri migliorati */}
        <View style={styles.categoriesContainer}>
          <FlatList
            data={MAIN_FILTERS}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesList}
            renderItem={({ item }) => {
              const isActive = item.id === 'all' ? 
                selectedCategory === item.id : 
                selectedFilters.includes(item.id);
                
              return (
                <FilterItem
                  item={item}
                  isActive={isActive}
                  onPress={() => {
                    if (item.id === 'all') {
                      setSelectedCategory('all');
                      setSelectedFilters([]);
                    } else {
                      toggleFilterAnimated(item.id);
                    }
                  }}
                />
              );
            }}
            ListFooterComponent={
              <MoreFiltersButton
                onPress={() => setFilterModalVisible(true)}
              />
            }
          />
        </View>

        {/* Contatore risultati */}
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsText}>
            {filteredSpots.length} {filteredSpots.length === 1 ? 'spot trovato' : 'spot trovati'}
          </Text>
        </View>
      </Animated.View>
      
      {/* FlatList riposizionata */}
      <Animated.FlatList
        data={filteredSpots}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: 220 }
        ]}
        renderItem={renderSpotCard}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        ListEmptyComponent={() => (
          <Animated.View 
            style={[
              styles.emptyContainer,
              {
                opacity: fadeInAnimation,
                transform: [{ translateY: fadeInAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0]
                })}]
              }
            ]}
          >
            <Ionicons name="search-outline" size={64} color="#CBD5E0" />
            <Text style={styles.emptyText}>Nessuno spot trovato</Text>
            <Text style={styles.emptySubtext}>Prova con un'altra ricerca o categoria</Text>
          </Animated.View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadSpots}
          />
        }
      />
      
      {/* Modal migliorato */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setFilterModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <Animated.View 
                style={[
                  styles.modalContent,
                  {
                    transform: [{ scale: filterModalVisible ? 1 : 0.9 }],
                    opacity: filterModalVisible ? 1 : 0
                  }
                ]}
              >
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Filtri</Text>
                  <TouchableOpacity 
                    style={styles.closeButton}
                    onPress={() => setFilterModalVisible(false)}
                  >
                    <Ionicons name="close" size={24} color="#4A5568" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.amenitiesSection}>
                  <Text style={styles.modalSectionTitle}>Caratteristiche</Text>
                  <View style={styles.amenitiesGrid}>
                    {AMENITIES.map((amenity) => {
                      const isSelected = selectedFilters.includes(amenity.id);
                      return (
                        <AmenityItem
                          key={amenity.id}
                          amenity={amenity}
                          isSelected={isSelected}
                          onPress={() => toggleFilterAnimated(amenity.id)}
                        />
                      );
                    })}
                  </View>
                </View>
                
                <TouchableOpacity 
                  style={styles.modalResetButton}
                  onPress={() => {
                    setSelectedCategory('all');
                    setSelectedFilters([]);
                    setFilterModalVisible(false);
                  }}
                >
                  <Text style={styles.modalResetButtonText}>Resetta filtri</Text>
                </TouchableOpacity>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <FloatingActionButton />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7FAFC',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#4A5568',
    fontWeight: '500',
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  headerGradient: {
    ...StyleSheet.absoluteFillObject,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 40,
    paddingBottom: 20,
    zIndex: 10,
    backgroundColor: '#FFF',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2D3748',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#718096',
    fontWeight: '500',
  },
  logoutButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: 'hidden',
    marginLeft: 15,
    shadowColor: '#f43f5e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  logoutGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#2D3748',
    fontWeight: '500',
  },
  currentLocationButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 48,
    height: 48,
    borderRadius: 16,
    overflow: 'hidden',
  },
  locationButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchResultsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 8,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    zIndex: 30,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  searchResultText: {
    fontSize: 15,
    color: '#4A5568',
    marginLeft: 8,
    flex: 1,
    fontWeight: '500',
  },
  categoriesContainer: {
    marginTop: 15,
    marginBottom: 10,
  },
  categoriesList: {
    paddingVertical: 5,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 5,
    backgroundColor: '#EDF2F7',
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    overflow: 'hidden',
  },
  categoryGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  categoryItemActive: {
    backgroundColor: '#3B82F6',
  },
  categoryText: {
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5568',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  moreFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 5,
    backgroundColor: '#EDF2F7',
    borderRadius: 50,
    borderWidth: 1,
    borderColor: '#CBD5E0',
    borderStyle: 'dashed',
  },
  moreFiltersText: {
    marginLeft: 5,
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5568',
  },
  resultsContainer: {
    marginBottom: 5,
    marginTop: 5,
  },
  resultsText: {
    fontSize: 14,
    color: '#718096',
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  card: {
    width: '100%',
    height: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
  },
  cardContent: {
    flex: 1,
    padding: 20,
    justifyContent: 'flex-end',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 10,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cardDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  cardInfoText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 50,
    marginRight: 8,
    marginBottom: 5,
    backdropFilter: 'blur(5px)',
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#4A5568',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.85,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2D3748',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  amenitiesSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 16,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 10,
    marginBottom: 10,
    overflow: 'hidden',
  },
  amenityGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  amenityItemActive: {
    backgroundColor: '#3B82F6',
  },
  amenityText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4A5568',
    fontWeight: '500',
  },
  amenityTextActive: {
    color: '#FFFFFF',
  },
  modalResetButton: {
    backgroundColor: '#EDF2F7',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  modalResetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  logoutModalContainer: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  logoutModalHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoutModalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2D3748',
    marginLeft: 10,
  },
  logoutModalText: {
    marginBottom: 24,
    fontSize: 16,
    color: '#4A5568',
    textAlign: 'center',
    lineHeight: 24,
  },
  logoutModalButtons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  logoutModalCancelButton: {
    flex: 1,
    backgroundColor: '#EDF2F7',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginRight: 8,
  },
  logoutModalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
  },
  logoutModalConfirmButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    marginLeft: 8,
  },
  logoutModalConfirmGradient: {
    width: '100%',
    height: '100%',
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutModalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});