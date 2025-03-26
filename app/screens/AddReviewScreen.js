import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';

import { getSpotById, addReview, getCurrentUser } from '../../utils/dataUtils';
import FirebaseService from '../../utils/FirebaseService';
import { auth } from '../../utils/firebaseSetup';

const { width } = Dimensions.get('window');
const STAR_SIZE = 40;

const AddReviewScreen = () => {
  const navigation = useNavigation();
  const { spotId } = useLocalSearchParams();
  
  const [spot, setSpot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userReview, setUserReview] = useState(null);
  const [hasReviewed, setHasReviewed] = useState(false);
  
  // Animazioni
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const starAnimations = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(0))).current;

  // Anima l'entrata della pagina
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.stagger(100, starAnimations.map(anim => 
        Animated.timing(anim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        })
      ))
    ]).start();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Verifica che l'utente sia autenticato
        if (!auth.currentUser) {
          Alert.alert(
            "Autenticazione richiesta",
            "Devi accedere per lasciare una recensione",
            [{ text: "OK", onPress: () => router.back() }]
          );
          return;
        }
        
        // Recupera i dati dello spot
        const spotResult = await FirebaseService.getSpotById(spotId);
        
        if (spotResult.success) {
          setSpot(spotResult.data);
        } else {
          Alert.alert('Errore', 'Impossibile caricare i dettagli dello spot');
          router.back();
          return;
        }
        
        // Recupera i dati dell'utente corrente
        const userProfileResult = await FirebaseService.getUserProfile(auth.currentUser.uid);
        if (userProfileResult.success) {
          setCurrentUser(userProfileResult.data);
        } else {
          // Usa solo i dati base dell'utente se il profilo completo non è disponibile
          setCurrentUser({
            id: auth.currentUser.uid,
            email: auth.currentUser.email,
            displayName: auth.currentUser.displayName || 'Utente'
          });
        }
        
        // Verifica se l'utente ha già recensito questo spot
        const userReviewResult = await FirebaseService.getUserReviewForSpot(
          auth.currentUser.uid, 
          spotId
        );
        
        if (userReviewResult.success && userReviewResult.exists) {
          // L'utente ha già recensito questo spot
          setHasReviewed(true);
          setUserReview(userReviewResult.data);
          setRating(userReviewResult.data.rating);
          setComment(userReviewResult.data.comment);
        }
      } catch (error) {
        console.error('Errore nel caricamento dei dati:', error);
        Alert.alert('Errore', 'Si è verificato un errore durante il caricamento dei dati');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [spotId]);

  const handleRatingChange = (value) => {
    if (hasReviewed) return; // Non permettere modifiche se esiste già una recensione
    
    setRating(value);
    
    // Anima le stelle
    starAnimations.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: index < value ? 1.2 : 1,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }).start();
      });
    });
  };

  const validateForm = () => {
    if (rating === 0) {
      Alert.alert('Valutazione richiesta', 'Seleziona un punteggio da 1 a 5 stelle');
      return false;
    }
    
    if (!comment.trim()) {
      Alert.alert('Commento richiesto', 'Aggiungi un commento per la tua recensione');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async () => {
    if (hasReviewed) {
      router.back();
      return;
    }
    
    if (!validateForm()) return;
    
    setSubmitting(true);
    
    try {
      // Preparazione dei dati della recensione
      const reviewData = {
        spotId,
        userId: auth.currentUser.uid,
        userName: currentUser.displayName || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Utente',
        rating,
        comment,
        createdAt: new Date()
      };
      
      // Invio recensione tramite FirebaseService
      const result = await FirebaseService.addReview(reviewData);
      
      if (result.success) {
        Alert.alert(
          'Recensione inviata',
          'Grazie per aver condiviso la tua esperienza!',
          [
            {
              text: 'Torna allo spot',
              onPress: () => router.back()
            }
          ]
        );
      } else {
        Alert.alert('Errore', result.error || 'Si è verificato un errore nell\'invio della recensione');
      }
    } catch (error) {
      console.error('Errore nell\'invio della recensione:', error);
      Alert.alert('Errore', 'Si è verificato un errore nell\'invio della recensione');
    } finally {
      setSubmitting(false);
    }
  };

  const renderRatingSelector = () => {
    return (
      <View style={styles.ratingContainer}>
        {[1, 2, 3, 4, 5].map((value, index) => (
          <Animated.View
            key={value}
            style={{
              transform: [
                { scale: starAnimations[index] }
              ]
            }}
          >
            <TouchableOpacity
              onPress={() => handleRatingChange(value)}
              style={styles.starButton}
              disabled={hasReviewed}
            >
              <Ionicons
                name={value <= rating ? "star" : "star-outline"}
                size={STAR_SIZE}
                color={value <= rating ? "#FFD700" : "#CBD5E0"}
              />
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    );
  };

  const getRatingText = () => {
    switch(rating) {
      case 0: return 'Seleziona una valutazione';
      case 1: return 'Non mi è piaciuto';
      case 2: return 'Potrebbe migliorare';
      case 3: return 'OK';
      case 4: return 'Buono';
      case 5: return 'Eccellente';
      default: return '';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Caricamento...</Text>
      </View>
    );
  }

  if (!spot) {
    return (
      <View style={styles.errorContainer}>
        <StatusBar style="dark" />
        <Ionicons name="alert-circle-outline" size={64} color="#E53E3E" />
        <Text style={styles.errorText}>Spot non trovato</Text>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            style={styles.buttonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.backButtonText}>Torna indietro</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <StatusBar style="dark" />
      
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <TouchableOpacity
          style={styles.headerBackButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>
          {hasReviewed ? 'La tua recensione' : 'Scrivi recensione'}
        </Text>
        
        <View style={styles.headerPlaceholder} />
      </LinearGradient>
      
      <ScrollView style={styles.scrollView}>
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          {hasReviewed && (
            <View style={styles.reviewNotice}>
              <Ionicons name="checkmark-circle" size={22} color="#48BB78" style={{marginRight: 8}} />
              <Text style={styles.reviewNoticeText}>
                Hai già recensito questo spot
              </Text>
            </View>
          )}
          
          <View style={styles.spotInfoCard}>
            <Text style={styles.spotName}>{spot.name}</Text>
            <Text style={styles.spotLocation}>{spot.location}</Text>
          </View>
          
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="star" size={22} color="#3B82F6" style={styles.sectionIcon} />
              Valutazione
            </Text>
            
            {renderRatingSelector()}
            
            <View style={[
              styles.ratingTextContainer,
              rating > 0 && styles[`ratingColor${rating}`]
            ]}>
              <Text style={styles.ratingHelperText}>{getRatingText()}</Text>
            </View>
          </View>
          
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="chatbubble-outline" size={22} color="#3B82F6" style={styles.sectionIcon} />
              Commento
            </Text>
            
            <TextInput
              style={[styles.textArea, hasReviewed && styles.textAreaDisabled]}
              placeholder="Condividi la tua esperienza in questo spot di studio..."
              placeholderTextColor="#A0AEC0"
              multiline
              textAlignVertical="top"
              numberOfLines={6}
              value={comment}
              onChangeText={hasReviewed ? undefined : setComment}
              editable={!hasReviewed}
            />
            
            {!hasReviewed && (
              <Text style={styles.helperText}>
                Sii dettagliato e aiuta altri studenti a capire se questo posto fa per loro
              </Text>
            )}
          </View>
          
          {!hasReviewed && (
            <View style={styles.tipsCard}>
              <View style={styles.tipHeader}>
                <Ionicons name="bulb-outline" size={22} color="#805AD5" />
                <Text style={styles.tipTitle}>Suggerimenti per recensioni utili</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#68D391" style={styles.tipIcon} />
                <Text style={styles.tipText}>Menziona il livello di rumore e se è adatto per la concentrazione</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#68D391" style={styles.tipIcon} />
                <Text style={styles.tipText}>Descrivi la disponibilità di prese elettriche e WiFi</Text>
              </View>
              <View style={styles.tipItem}>
                <Ionicons name="checkmark-circle" size={16} color="#68D391" style={styles.tipIcon} />
                <Text style={styles.tipText}>Indica se il posto è comodo per sessioni di studio prolungate</Text>
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
      
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={submitting}
        >
          <Text style={styles.cancelButtonText}>
            {hasReviewed ? 'Chiudi' : 'Annulla'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.submitButton, 
            submitting && styles.submitButtonDisabled,
            hasReviewed && styles.submitButtonConfirm
          ]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <LinearGradient
            colors={
              hasReviewed ? 
              ['#48BB78', '#38A169'] : 
              submitting ? 
              ['#93C5FD', '#93C5FD'] : 
              ['#3B82F6', '#2563EB']
            }
            style={styles.buttonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {submitting ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" style={styles.submitButtonLoader} />
                <Text style={styles.submitButtonText}>Invio in corso...</Text>
              </>
            ) : (
              <Text style={styles.submitButtonText}>
                {hasReviewed ? 'Torna allo spot' : 'Invia recensione'}
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAFC',
  },
  header: {
    height: 100,
    paddingTop: 40,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerPlaceholder: {
    width: 40,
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
    marginBottom: 24,
    marginTop: 16,
  },
  backButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonGradient: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  reviewNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FFF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#C6F6D5',
  },
  reviewNoticeText: {
    fontSize: 16,
    color: '#2F855A',
    fontWeight: '600',
  },
  spotInfoCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  spotName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: 4,
  },
  spotLocation: {
    fontSize: 16,
    color: '#718096',
  },
  formSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    marginRight: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 16,
  },
  starButton: {
    padding: 6,
  },
  ratingTextContainer: {
    alignSelf: 'center',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 16,
    backgroundColor: '#EDF2F7',
    marginTop: 8,
  },
  ratingColor1: {
    backgroundColor: '#FEEBEE',
  },
  ratingColor2: {
    backgroundColor: '#FFF3E0',
  },
  ratingColor3: {
    backgroundColor: '#E8F5E9',
  },
  ratingColor4: {
    backgroundColor: '#E3F2FD',
  },
  ratingColor5: {
    backgroundColor: '#E8EAF6',
  },
  ratingHelperText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5568',
  },
  textArea: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    fontSize: 16,
    color: '#2D3748',
    height: 160,
    textAlignVertical: 'top',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  textAreaDisabled: {
    backgroundColor: '#F7FAFC',
    color: '#718096',
    borderColor: '#EDF2F7',
  },
  helperText: {
    fontSize: 14,
    color: '#718096',
    marginTop: 12,
    fontStyle: 'italic',
  },
  tipsCard: {
    backgroundColor: '#F5F0FF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4A5568',
    marginLeft: 8,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tipIcon: {
    marginRight: 8,
    marginTop: 2,
  },
  tipText: {
    fontSize: 14,
    color: '#4A5568',
    flex: 1,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    borderRadius: 12,
    marginRight: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4A5568',
  },
  submitButton: {
    flex: 2,
    borderRadius: 12,
    marginLeft: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonDisabled: {
    opacity: 0.8,
  },
  submitButtonConfirm: {
    flex: 2,
  },
  submitButtonLoader: {
    marginRight: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
});

export default AddReviewScreen; 