import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Animated,
  Share,
  Dimensions,
  Linking,
  Platform,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import ReviewCard from '../components/ReviewCard';
import { getSpotById, getReviewsBySpotId, getCurrentUser, updateFavorite } from '../utils/dataUtils';
import FirebaseService from '../utils/FirebaseService';
import { auth } from '../utils/firebaseSetup';

const { width } = Dimensions.get('window');
const HEADER_HEIGHT = 300;

const SpotDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { spotId } = useLocalSearchParams();
  
  const [spot, setSpot] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [error, setError] = useState(null);
  const [hasUserReviewed, setHasUserReviewed] = useState(false);
  const [userReview, setUserReview] = useState(null);
  
  // Animazioni
  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Gestisci l'animazione di entrata
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Controlla se lo spot è tra i preferiti quando viene caricato
  useEffect(() => {
    const checkFavoriteStatus = async () => {
      try {
        if (auth.currentUser) {
          const result = await FirebaseService.isSpotFavorite(spotId);
          if (result.success) {
            setIsFavorite(result.isFavorite);
          }
        }
      } catch (error) {
        console.error('Errore nel controllo dei preferiti:', error);
      }
    };

    checkFavoriteStatus();
  }, [spotId]);

  // Controlla se l'utente ha già recensito lo spot
  useEffect(() => {
    const checkUserReview = async () => {
      try {
        if (auth.currentUser) {
          const result = await FirebaseService.hasUserReviewedSpot(
            auth.currentUser.uid,
            spotId
          );
          
          if (result.success && result.exists) {
            setHasUserReviewed(true);
            
            // Recupera i dettagli della recensione dell'utente
            const reviewResult = await FirebaseService.getUserReviewForSpot(
              auth.currentUser.uid,
              spotId
            );
            
            if (reviewResult.success && reviewResult.exists) {
              setUserReview(reviewResult.data);
            }
          }
        }
      } catch (error) {
        console.error('Errore nel controllo delle recensioni:', error);
      }
    };
    
    checkUserReview();
  }, [spotId]);

  useEffect(() => {
    const fetchSpot = async () => {
      try {
        const result = await FirebaseService.getSpotById(spotId);
        
        if (result.success) {
          setSpot(result.data);
          
          // Recupera SEMPRE le recensioni complete
          const reviewsResult = await FirebaseService.getReviewsBySpotId(spotId);
          if (reviewsResult.success) {
            // Importante: salva le recensioni sia nello stato locale che nello spot
            setReviews(reviewsResult.data);
            setSpot(prev => ({
              ...prev, 
              fullReviews: reviewsResult.data,
              reviewCount: reviewsResult.data.length
            }));
          }
        } else {
          setError(result.error || 'Spot non trovato');
        }
      } catch (err) {
        console.error('Errore nel caricamento dello spot:', err);
        setError('Errore nel caricamento dei dati');
      } finally {
        setLoading(false);
      }
    };

    fetchSpot();
  }, [spotId]);

  const handleFavoriteToggle = async () => {
    // Verifica se l'utente è autenticato
    if (!auth.currentUser) {
      Alert.alert(
        "Autenticazione richiesta",
        "Per salvare uno spot tra i preferiti devi accedere al tuo account",
        [
          {
            text: "OK",
            style: "default"
          }
        ]
      );
      return;
    }
    
    // Aggiorna l'UI immediatamente per feedback
    const newFavoriteState = !isFavorite;
    setIsFavorite(newFavoriteState);
    
    try {
      // Salva nel database
      const result = await FirebaseService.updateFavorite(
        auth.currentUser.uid,
        spotId,
        newFavoriteState
      );
      
      if (!result.success) {
        // Se c'è un errore, ripristina lo stato precedente
        setIsFavorite(!newFavoriteState);
        Alert.alert("Errore", "Impossibile aggiornare i preferiti");
      }
    } catch (error) {
      console.error("Errore nell'aggiornamento dei preferiti:", error);
      setIsFavorite(!newFavoriteState);
      Alert.alert("Errore", "Si è verificato un problema nell'aggiornamento dei preferiti");
    }
  };

  const handleReviewPress = () => {
    // Verifica se l'utente è autenticato
    if (!auth.currentUser) {
      Alert.alert(
        "Autenticazione richiesta",
        "Per recensire uno spot devi accedere al tuo account",
        [
          {
            text: "OK",
            style: "default"
          }
        ]
      );
      return;
    }
    
    // Se l'utente ha già recensito, mostra un messaggio
    if (hasUserReviewed && userReview) {
      Alert.alert(
        "Hai già recensito questo spot",
        "Puoi visualizzare la tua recensione, ma non puoi aggiungerne un'altra",
        [
          {
            text: "Visualizza recensione",
            onPress: () => {
              router.push({
                pathname: '/AddReview',
                params: { spotId }
              });
            }
          },
          {
            text: "Chiudi",
            style: "cancel"
          }
        ]
      );
      return;
    }
    
    // Se non ha ancora recensito, vai alla pagina di recensione
    router.push({
      pathname: '/AddReview',
      params: { spotId }
    });
  };

  const handleReportPress = () => {
    router.push({
      pathname: '/ReportSpot',
      params: { spotId }
    });
  };
  
  const handleSharePress = async () => {
    if (!spot) return;
    
    try {
      const result = await Share.share({
        message: `Dai un'occhiata a ${spot.name} su StudySpot! Un ottimo posto per studiare a ${spot.location}.`,
        // url: 'https://studyspot.app/spots/' + spotId, // Se avessi un deep link
      });
    } catch (error) {
      console.error('Errore nella condivisione:', error);
    }
  };
  
  const handleDirectionsPress = () => {
    if (!spot || !spot.coordinates) return;
    
    const { latitude, longitude } = spot.coordinates;
    const label = encodeURIComponent(spot.name);
    
    let url;
    if (Platform.OS === 'ios') {
      url = `maps://app?saddr=Current%20Location&daddr=${latitude},${longitude}&dname=${label}`;
    } else {
      url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${label}`;
    }
    
    Linking.openURL(url).catch(err => {
      console.error('Errore nell\'apertura della mappa:', err);
    });
  };

  const renderFeatureBadges = () => {
    const featureIcons = {
      'wifi': { name: 'wifi', label: 'Wi-Fi', color: '#4299E1' },
      'quiet': { name: 'volume-low', label: 'Silenzioso', color: '#805AD5' },
      'power': { name: 'flash', label: 'Prese', color: '#F6AD55' },
      'indoor': { name: 'home', label: 'Al chiuso', color: '#9AE6B4' },
      'outdoor': { name: 'leaf', label: 'All\'aperto', color: '#68D391' },
      'coffee': { name: 'cafe', label: 'Caffè', color: '#F6AD55' },
      'free': { name: 'cash-outline', label: 'Gratuito', color: '#48BB78' },
      '24h': { name: 'time', label: '24 ore', color: '#4299E1' },
      'group-friendly': { name: 'people', label: 'Gruppi', color: '#F687B3' },
    };

    if (!spot || !spot.features || spot.features.length === 0) {
      return (
        <Text style={styles.noFeaturesText}>Nessuna caratteristica specificata</Text>
      );
    }

    return (
      <View style={styles.featuresContainer}>
        {spot.features.map((feature, index) => {
          const featureInfo = featureIcons[feature] || { name: 'checkmark', label: feature, color: '#A0AEC0' };
          
          return (
            <View key={index} style={[styles.featureBadge, { backgroundColor: `${featureInfo.color}20` }]}>
              <Ionicons name={featureInfo.name} size={16} color={featureInfo.color} />
              <Text style={[styles.featureText, { color: featureInfo.color }]}>
                {featureInfo.label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };
  
  // Animazioni basate sullo scroll
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT - 100],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });
  
  const imageScale = scrollY.interpolate({
    inputRange: [-100, 0],
    outputRange: [1.2, 1],
    extrapolate: 'clamp'
  });
  
  const imageTranslateY = scrollY.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: [0, 0, 50],
    extrapolate: 'clamp'
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#4299E1" />
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar style="dark" />
        <Ionicons name="alert-circle-outline" size={64} color="#E53E3E" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Torna indietro</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header animato */}
      <Animated.View style={[
        styles.header,
        { opacity: headerOpacity }
      ]}>
        <LinearGradient
          colors={['#3B82F6', '#2563EB']}
          style={styles.headerGradient}
        />
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.headerBackButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{spot.name}</Text>
          <TouchableOpacity 
            style={styles.headerActionButton}
            onPress={handleSharePress}
          >
            <Ionicons name="share-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>
      
      <Animated.ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        bounces={true}
      >
        {/* Immagine con effetto parallasse */}
        <Animated.View style={[
          styles.imageContainer,
          {
            transform: [
              { scale: imageScale },
              { translateY: imageTranslateY }
            ]
          }
        ]}>
          <Image
            source={{ uri: spot.imageUrl || 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80' }}
            style={styles.image}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.imageOverlay}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          
          {/* Pulsante torna indietro fluttuante */}
          <TouchableOpacity 
            style={styles.backButtonFloating}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={24} color="#FFF" />
          </TouchableOpacity>
          
          {/* Info spot sovrapposte all'immagine */}
          <View style={styles.imageContent}>
            <View style={styles.titleContainer}>
              <Text style={styles.name}>{spot.name}</Text>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={18} color="#FFD700" />
                <Text style={styles.rating}>{spot.rating?.toFixed(1) || 'N/D'}</Text>
              </View>
            </View>
            <Text style={styles.location}>{spot.location}</Text>
          </View>
        </Animated.View>
        
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          {/* Pulsanti azione */}
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleFavoriteToggle}
            >
              <View style={[
                styles.actionButtonIcon,
                isFavorite && styles.actionButtonIconActive
              ]}>
                <Ionicons
                  name={isFavorite ? "heart" : "heart-outline"}
                  size={22}
                  color={isFavorite ? "#FFFFFF" : "#3B82F6"}
                />
              </View>
              <Text style={styles.actionButtonText}>
                {isFavorite ? "Salvato" : "Salva"}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleReportPress}
            >
              <View style={styles.actionButtonIcon}>
                <Ionicons name="flag-outline" size={22} color="#3B82F6" />
              </View>
              <Text style={styles.actionButtonText}>Segnala</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleDirectionsPress}
            >
              <View style={styles.actionButtonIcon}>
                <Ionicons name="navigate-outline" size={22} color="#3B82F6" />
              </View>
              <Text style={styles.actionButtonText}>Indicazioni</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleSharePress}
            >
              <View style={styles.actionButtonIcon}>
                <Ionicons name="share-social-outline" size={22} color="#3B82F6" />
              </View>
              <Text style={styles.actionButtonText}>Condividi</Text>
            </TouchableOpacity>
          </View>
          
          {/* Sezione Descrizione */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="information-circle-outline" size={22} color="#3B82F6" style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Descrizione</Text>
            </View>
            <Text style={styles.description}>{spot.description}</Text>
          </View>
          
          {/* Info aggiuntive */}
          {spot.distance && (
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <Ionicons name="location" size={20} color="#3B82F6" />
                  <Text style={styles.infoText}>Distanza: {spot.distanceText}</Text>
                </View>
                
                {spot.category && (
                  <View style={styles.infoItem}>
                    <Ionicons name="bookmark" size={20} color="#3B82F6" />
                    <Text style={styles.infoText}>Categoria: {spot.category}</Text>
                  </View>
                )}
              </View>
            </View>
          )}
          
          {/* Sezione Caratteristiche */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="options-outline" size={22} color="#3B82F6" style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Caratteristiche</Text>
            </View>
            {renderFeatureBadges()}
          </View>
          
          {/* Sezione Recensioni */}
          <View style={styles.section}>
            <View style={styles.reviewHeaderRow}>
              <View style={styles.sectionHeader}>
                <Ionicons name="chatbubble-outline" size={22} color="#3B82F6" style={styles.sectionIcon} />
                <Text style={styles.sectionTitle}>Recensioni</Text>
              </View>
              
              <TouchableOpacity 
                style={styles.addReviewButton} 
                onPress={handleReviewPress}
              >
                <Text style={styles.addReviewText}>
                  {hasUserReviewed ? "La tua recensione" : "Aggiungi"}
                </Text>
                <Ionicons 
                  name={hasUserReviewed ? "eye-outline" : "add-circle-outline"} 
                  size={20} 
                  color="#3B82F6" 
                />
              </TouchableOpacity>
            </View>
            
            {/* Se l'utente ha già recensito, mostra la recensione in evidenza */}
            {hasUserReviewed && userReview && (
              <View style={styles.userReviewContainer}>
                <View style={styles.userReviewHeader}>
                  <Ionicons name="person-circle" size={22} color="#3B82F6" />
                  <Text style={styles.userReviewHeaderText}>La tua recensione</Text>
                </View>
                <ReviewCard key={userReview.id} review={userReview} highlight={true} />
              </View>
            )}
            
            {/* Mostra le recensioni o messaggio "nessuna recensione" */}
            {reviews && reviews.length > 0 ? (
              <View>
                {hasUserReviewed && reviews.length > 1 && (
                  <Text style={styles.otherReviewsText}>Altre recensioni</Text>
                )}
                {reviews
                  .filter(review => !hasUserReviewed || review.id !== userReview?.id)
                  .map(review => (
                    <ReviewCard key={review.id} review={review} />
                  ))
                }
              </View>
            ) : (
              <View style={styles.noReviewsContainer}>
                <Ionicons name="chatbubbles-outline" size={48} color="#CBD5E0" />
                <Text style={styles.noReviewsText}>
                  Nessuna recensione disponibile
                </Text>
                <Text style={styles.noReviewsSubText}>
                  Sii il primo a recensire questo spot!
                </Text>
                {!hasUserReviewed && (
                  <TouchableOpacity 
                    style={styles.writeReviewButton}
                    onPress={handleReviewPress}
                  >
                    <LinearGradient
                      colors={['#3B82F6', '#2563EB']}
                      style={styles.writeReviewGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={styles.writeReviewText}>Scrivi una recensione</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
          
          {/* Spazio vuoto alla fine per evitare che l'ultimo elemento sia nascosto */}
          <View style={styles.footer} />
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAFC',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#4A5568',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A5568',
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  backButton: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  backButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    zIndex: 10,
  },
  headerGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  headerBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginHorizontal: 10,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    height: HEADER_HEIGHT,
    width: '100%',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  backButtonFloating: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  imageContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  rating: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 6,
  },
  location: {
    fontSize: 16,
    color: '#F0F0F0',
    marginBottom: 10,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  content: {
    backgroundColor: '#F7FAFC',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -40,
    paddingTop: 24,
    paddingHorizontal: 20,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
  },
  actionButtonIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionButtonIconActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  actionButtonText: {
    fontSize: 13,
    color: '#4A5568',
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionIcon: {
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3748',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#4A5568',
  },
  infoCard: {
    backgroundColor: '#EBF8FF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4A5568',
    marginLeft: 8,
    fontWeight: '500',
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  featureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
  },
  featureText: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '600',
  },
  noFeaturesText: {
    fontSize: 15,
    color: '#718096',
    fontStyle: 'italic',
    marginTop: 10,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addReviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  addReviewText: {
    fontSize: 15,
    color: '#3B82F6',
    fontWeight: '600',
    marginRight: 4,
  },
  // Container della recensione dell'utente
  userReviewContainer: {
    marginBottom: 20,
    backgroundColor: '#EBF8FF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  userReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userReviewHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D3748',
    marginLeft: 8,
  },
  otherReviewsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
    marginTop: 8,
    marginBottom: 16,
  },
  noReviewsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    backgroundColor: '#EDF2F7',
    borderRadius: 16,
  },
  noReviewsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A5568',
    marginTop: 16,
  },
  noReviewsSubText: {
    fontSize: 14,
    color: '#718096',
    marginBottom: 20,
    marginTop: 4,
  },
  writeReviewButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  writeReviewGradient: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  writeReviewText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  footer: {
    height: 40,
  },
});

export default SpotDetailScreen; 