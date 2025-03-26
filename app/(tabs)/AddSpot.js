import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import FirebaseService from '../../utils/FirebaseService';

const { width } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const FEATURES = [
  { id: 'wifi', label: 'Wi-Fi', icon: 'wifi' },
  { id: 'quiet', label: 'Silenzioso', icon: 'volume-low' },
  { id: 'power', label: 'Prese', icon: 'flash' },
  { id: 'indoor', label: 'Al chiuso', icon: 'home' },
  { id: 'outdoor', label: "All'aperto", icon: 'leaf' },
  { id: 'coffee', label: 'Caffè', icon: 'cafe' },
  { id: 'free', label: 'Gratuito', icon: 'cash-outline' },
  { id: '24h', label: '24 ore', icon: 'time' },
  { id: 'group-friendly', label: 'Gruppi', icon: 'people' },
];

const CATEGORIES = [
  { id: 'cafe', label: 'Caffè', icon: 'cafe' },
  { id: 'library', label: 'Biblioteca', icon: 'book' },
  { id: 'park', label: 'Parco', icon: 'leaf' },
  { id: 'coworking', label: 'Coworking', icon: 'people' },
  { id: 'other', label: 'Altro', icon: 'grid' }
];

export default function AddSpot() {
  const router = useRouter();
  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('cafe');
  const [image, setImage] = useState(null);
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [coordinates, setCoordinates] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Stati per l'autocompletamento degli indirizzi
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Review states (opzionali)
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  
  // Animation states
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const scrollViewRef = useRef(null);
  
  // Animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);
  
  const animateButton = (value) => {
    return {
      transform: [
        { scale: value.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1]
        }) },
      ],
    };
  };
  
  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permesso negato', 'Devi concedere il permesso per accedere alla galleria');
      return;
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };
  
  // Funzione per cercare luoghi tramite Nominatim (servizio gratuito di OpenStreetMap)
  const searchPlaces = async (query) => {
    if (query.length < 3) {
      setShowSearchResults(false);
      return;
    }
    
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
      setShowSearchResults(data.length > 0);
    } catch (error) {
      console.error('Errore nella ricerca luoghi:', error);
      
      // Soluzione alternativa: usa dati mock per località in Italia quando la connessione fallisce
      if (query.length >= 3) {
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
          }
        ];
        
        // Filtra i risultati in base alla query
        const filteredLocations = mockLocations.filter(
          loc => loc.display_name.toLowerCase().includes(query.toLowerCase())
        );
        
        setSearchResults(filteredLocations);
        setShowSearchResults(filteredLocations.length > 0);
      }
    } finally {
      setIsSearching(false);
    }
  };
  
  // Funzione per selezionare un luogo dai risultati di ricerca
  const selectPlace = (place) => {
    // Estrai le coordinate dal risultato della ricerca
    const selectedCoords = {
      latitude: parseFloat(place.lat),
      longitude: parseFloat(place.lon)
    };
    
    // Aggiorna lo stato del componente
    setCoordinates(selectedCoords);
    setLocation(place.display_name);
    setShowSearchResults(false);
  };
  
  const getCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permesso negato', 'Devi concedere il permesso per accedere alla posizione');
      return;
    }
    
    setLoading(true);
    
    try {
      const location = await Location.getCurrentPositionAsync({});
      
      // Assicurati che latitude e longitude siano numeri, non stringhe
      const coords = {
        latitude: parseFloat(location.coords.latitude),
        longitude: parseFloat(location.coords.longitude)
      };
      
      console.log("Coordinate ottenute:", coords);
      setCoordinates(coords);
      
      // Traduci coordinate in indirizzo
      const addresses = await Location.reverseGeocodeAsync({
        latitude: coords.latitude,
        longitude: coords.longitude
      });
      
      if (addresses && addresses.length > 0) {
        const address = addresses[0];
        setLocation(`${address.street || ''}, ${address.city || ''}`);
      }
    } catch (error) {
      console.error("Errore nella geolocalizzazione:", error);
      Alert.alert('Errore', 'Impossibile ottenere la posizione attuale');
    } finally {
      setLoading(false);
    }
  };
  
  const toggleFeature = (featureId) => {
    setSelectedFeatures(prevFeatures => {
      if (prevFeatures.includes(featureId)) {
        return prevFeatures.filter(id => id !== featureId);
      } else {
        return [...prevFeatures, featureId];
      }
    });
  };
  
  const handleSubmit = async () => {
    if (!name || !description || !location) {
      Alert.alert('Dati mancanti', 'Compila tutti i campi obbligatori (nome, descrizione, posizione)');
      return;
    }
    
    if (!image) {
      Alert.alert('Immagine mancante', 'Carica un\'immagine dello spot');
      return;
    }
    
    if (!coordinates || !coordinates.latitude || !coordinates.longitude) {
      Alert.alert('Posizione mancante', 'Seleziona una posizione valida utilizzando il pulsante di localizzazione');
      return;
    }
    
    // Assicurati che le coordinate siano numeri
    const validCoordinates = {
      latitude: parseFloat(coordinates.latitude),
      longitude: parseFloat(coordinates.longitude)
    };
    
    console.log("Coordinate prima dell'invio:", validCoordinates);
    
    setLoading(true);
    
    try {
      console.log("Iniziando l'upload dell'immagine:", image);
      
      // Verifica che l'URI dell'immagine sia valido
      if (!image.startsWith('file://')) {
        console.warn("L'URI dell'immagine non inizia con file://:", image);
        // Tenta di correggere l'URI se necessario
        if (Platform.OS === 'ios' && !image.startsWith('file://')) {
          image = `file://${image}`;
          console.log("URI corretto per iOS:", image);
        }
      }
      
      // Upload dell'immagine a Firebase Storage
      let imageUrl;
      try {
        imageUrl = await FirebaseService.uploadImage(image);
        console.log("Immagine caricata con successo, URL:", imageUrl);
      } catch (uploadError) {
        console.error("Errore specifico durante l'upload dell'immagine:", uploadError);
        Alert.alert(
          'Errore di caricamento', 
          'Non è stato possibile caricare l\'immagine. Prova a selezionare un\'altra immagine o a riavviare l\'app.',
          [
            { text: 'OK' }
          ]
        );
        setLoading(false);
        return;
      }
      
      // Creazione dello spot
      const newSpot = {
        name,
        description,
        location,
        category,
        features: selectedFeatures,
        coordinates: validCoordinates,
        imageUrl,
        rating: 0, // Rating iniziale
        reviewCount: 0, // Conteggio recensioni iniziale
      };
      
      console.log("Creando nuovo spot con dati:", JSON.stringify(newSpot));
      const result = await FirebaseService.addSpot(newSpot);
      
      if (result.success) {
        // Se è stata inserita una recensione
        if (showReviewForm && rating > 0) {
          const reviewData = {
            spotId: result.data.id,
            rating: rating,
            text: review,
            createdAt: new Date().toISOString(),
            // Aggiungere userId quando implementi l'autenticazione
          };
          
          await FirebaseService.addReview(reviewData);
          
          // Aggiorna il rating dello spot
          await FirebaseService.updateSpotRating(result.data.id, rating, 1);
        }
        
        // Invia un evento globale per aggiornare la lista nella schermata principale
        // Utilizza un piccolo ritardo per assicurarsi che i dati siano aggiornati nel database
        setTimeout(() => {
          if (global.EventEmitter) {
            global.EventEmitter.emit('spotAdded', result.data);
            console.log("Evento spotAdded emesso per aggiornare la lista degli spot");
          }
        }, 500);
        
        Alert.alert('Successo', 'Spot aggiunto correttamente!', [
          { text: 'OK', onPress: () => {
            // Reindirizza alla schermata principale
            router.push('/');
          }}
        ]);
      } else {
        Alert.alert('Errore', result.error || 'Errore durante l\'aggiunta dello spot');
      }
    } catch (error) {
      console.error("Errore completo:", error);
      Alert.alert('Errore', 'Impossibile aggiungere lo spot. Riprova più tardi.');
    } finally {
      setLoading(false);
    }
  };
  
  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <TouchableOpacity 
          key={i} 
          onPress={() => setRating(i)}
          style={styles.starContainer}
        >
          <Ionicons 
            name={i <= rating ? "star" : "star-outline"} 
            size={36} 
            color={i <= rating ? "#FFD700" : "#CBD5E0"} 
          />
        </TouchableOpacity>
      );
    }
    return stars;
  };
  
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView 
        style={styles.container}
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
          <View style={styles.header}>
            <Text style={styles.title}>Aggiungi nuovo spot</Text>
            <Text style={styles.subtitle}>Condividi un ottimo posto dove studiare</Text>
          </View>
          
          <View style={styles.formCard}>
            <View style={styles.section}>
              <Text style={styles.label}>Nome*</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="bookmark-outline" size={22} color="#3B82F6" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Nome dello spot"
                  placeholderTextColor="#A0AEC0"
                />
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.label}>Descrizione*</Text>
              <View style={[styles.inputContainer, styles.textAreaContainer]}>
                <Ionicons name="create-outline" size={22} color="#3B82F6" style={[styles.inputIcon, {alignSelf: 'flex-start', marginTop: 14}]} />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Descrivi questo posto"
                  placeholderTextColor="#A0AEC0"
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.label}>Posizione*</Text>
              <View style={styles.locationContainer}>
                <View style={[styles.inputContainer, {flex: 1}]}>
                  <Ionicons name="location-outline" size={22} color="#3B82F6" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={location}
                    onChangeText={(text) => {
                      setLocation(text);
                      searchPlaces(text);
                    }}
                    placeholder="Indirizzo dello spot"
                    placeholderTextColor="#A0AEC0"
                  />
                  {isSearching && (
                    <ActivityIndicator size="small" color="#3B82F6" style={{marginRight: 10}} />
                  )}
                </View>
                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={getCurrentLocation}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={['#3B82F6', '#2563EB']}
                    style={styles.gradientBtn}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons name="locate" size={24} color="#FFFFFF" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
              
              {/* Risultati della ricerca */}
              {showSearchResults && (
                <Animated.View style={styles.searchResultsContainer}>
                  {searchResults.map((place, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.searchResultItem}
                      onPress={() => selectPlace(place)}
                    >
                      <Ionicons name="location-outline" size={18} color="#3B82F6" />
                      <Text style={styles.searchResultText} numberOfLines={2}>
                        {place.display_name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </Animated.View>
              )}
            </View>
            
            <View style={styles.section}>
              <Text style={styles.label}>Categoria</Text>
              <View style={styles.categoryContainer}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryItem,
                      category === cat.id && styles.categoryItemActive
                    ]}
                    onPress={() => setCategory(cat.id)}
                  >
                    {category === cat.id && (
                      <LinearGradient
                        colors={['#3B82F6', '#2563EB']}
                        style={styles.gradientCategory}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      />
                    )}
                    <Ionicons
                      name={cat.icon}
                      size={20}
                      color={category === cat.id ? '#FFFFFF' : '#4A5568'}
                    />
                    <Text
                      style={[
                        styles.categoryText,
                        category === cat.id && styles.categoryTextActive
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.label}>Foto*</Text>
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={pickImage}
              >
                {image ? (
                  <Image source={{ uri: image }} style={styles.previewImage} />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <LinearGradient
                      colors={['#EDF2F7', '#E2E8F0']}
                      style={styles.gradientUpload}
                    />
                    <Ionicons name="camera" size={46} color="#3B82F6" />
                    <Text style={styles.uploadPlaceholderText}>Tocca per caricare un'immagine</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.label}>Caratteristiche</Text>
              <View style={styles.featuresContainer}>
                {FEATURES.map((feature) => (
                  <TouchableOpacity
                    key={feature.id}
                    style={[
                      styles.featureItem,
                      selectedFeatures.includes(feature.id) && styles.featureItemActive
                    ]}
                    onPress={() => toggleFeature(feature.id)}
                  >
                    {selectedFeatures.includes(feature.id) && (
                      <LinearGradient
                        colors={['#3B82F6', '#2563EB']}
                        style={styles.gradientFeature}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      />
                    )}
                    <Ionicons
                      name={feature.icon}
                      size={20}
                      color={selectedFeatures.includes(feature.id) ? '#FFFFFF' : '#4A5568'}
                    />
                    <Text
                      style={[
                        styles.featureText,
                        selectedFeatures.includes(feature.id) && styles.featureTextActive
                      ]}
                    >
                      {feature.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.section}>
              <View style={styles.reviewToggleContainer}>
                <Text style={styles.label}>Aggiungi recensione (opzionale)</Text>
                <TouchableOpacity 
                  style={styles.toggleButton}
                  onPress={() => setShowReviewForm(!showReviewForm)}
                >
                  <Text style={styles.toggleButtonText}>
                    {showReviewForm ? 'Nascondi' : 'Mostra'}
                  </Text>
                  <Ionicons 
                    name={showReviewForm ? 'chevron-up' : 'chevron-down'} 
                    size={18} 
                    color="#3B82F6" 
                  />
                </TouchableOpacity>
              </View>
              
              {showReviewForm && (
                <Animated.View 
                  style={[
                    styles.reviewFormContainer,
                    { opacity: fadeAnim }
                  ]}
                >
                  <Text style={styles.ratingLabel}>Valutazione</Text>
                  <View style={styles.starsContainer}>
                    {renderStars()}
                  </View>
                  
                  <Text style={styles.reviewLabel}>Recensione (opzionale)</Text>
                  <View style={[styles.inputContainer, styles.textAreaContainer]}>
                    <Ionicons name="chatbubble-outline" size={22} color="#3B82F6" style={[styles.inputIcon, {alignSelf: 'flex-start', marginTop: 14}]} />
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={review}
                      onChangeText={setReview}
                      placeholder="Scrivi la tua recensione..."
                      placeholderTextColor="#A0AEC0"
                      multiline
                      numberOfLines={4}
                    />
                  </View>
                </Animated.View>
              )}
            </View>
          </View>
          
          <AnimatedTouchable
            style={[styles.submitButton, animateButton(scaleAnim)]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              style={styles.gradientSubmit}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="add-circle-outline" size={22} color="#FFFFFF" style={{marginRight: 8}} />
                  <Text style={styles.submitButtonText}>Aggiungi Spot</Text>
                </>
              )}
            </LinearGradient>
          </AnimatedTouchable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAFC',
    padding: 20,
  },
  header: {
    marginBottom: 24,
    marginTop: 50,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    color: '#718096',
    fontWeight: '500',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#2D3748',
  },
  textAreaContainer: {
    alignItems: 'flex-start',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginLeft: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    overflow: 'hidden',
  },
  gradientBtn: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  gradientCategory: {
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
    marginLeft: 8,
    fontWeight: '500',
    color: '#4A5568',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  imageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: '#EDF2F7',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradientUpload: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  uploadPlaceholderText: {
    marginTop: 10,
    fontSize: 16,
    color: '#718096',
    fontWeight: '500',
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  gradientFeature: {
    position: 'absolute',
    left: 0, 
    right: 0,
    top: 0,
    bottom: 0,
  },
  featureItemActive: {
    backgroundColor: '#3B82F6',
  },
  featureText: {
    marginLeft: 8,
    fontWeight: '500',
    color: '#4A5568',
  },
  featureTextActive: {
    color: '#FFFFFF',
  },
  reviewToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  toggleButtonText: {
    color: '#3B82F6',
    fontWeight: '600',
    marginRight: 4,
  },
  reviewFormContainer: {
    backgroundColor: '#F7FAFC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ratingLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 10,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  starContainer: {
    marginHorizontal: 5,
  },
  reviewLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 10,
  },
  submitButton: {
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },
  gradientSubmit: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  searchResultsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: 200,
    overflow: 'hidden',
    zIndex: 10,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  searchResultText: {
    fontSize: 14,
    color: '#4A5568',
    marginLeft: 10,
    flex: 1,
    fontWeight: '500',
  },
}); 