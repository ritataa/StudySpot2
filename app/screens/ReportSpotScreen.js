import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  ScrollView, 
  SafeAreaView,
  Animated,
  ActivityIndicator,
  Dimensions,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');
const REASONS = [
  { id: 'incorrect', label: 'Informazioni non corrette', icon: 'information-circle-outline' },
  { id: 'closed', label: 'Posto chiuso', icon: 'close-circle-outline' },
  { id: 'inappropriate', label: 'Contenuto inappropriato', icon: 'warning-outline' },
  { id: 'duplicate', label: 'Duplicato', icon: 'copy-outline' },
  { id: 'other', label: 'Altro', icon: 'ellipsis-horizontal-circle-outline' }
];

const ReportSpotScreen = () => {
  const { spotId } = useLocalSearchParams();
  
  const [selectedReason, setSelectedReason] = useState('');
  const [otherReason, setOtherReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  
  // Animazioni
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  
  // Controlla se il modulo è valido per abilitare il pulsante di invio
  const isFormValid = () => {
    if (selectedReason === 'other') {
      return otherReason.trim().length > 0 && description.trim().length > 0;
    }
    return selectedReason && description.trim().length > 0;
  };
  
  useEffect(() => {
    // Animazioni di entrata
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
    
    // Listener tastiera
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });
    
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);
  
  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };
  
  const handleReasonSelect = (reasonId) => {
    setSelectedReason(reasonId);
    if (reasonId !== 'other') {
      setOtherReason('');
    }
  };
  
  const handleSubmit = () => {
    if (!isFormValid()) {
      Alert.alert('Informazioni mancanti', 'Compila tutti i campi richiesti');
      return;
    }
    
    animateButton();
    setIsSubmitting(true);
    
    // Simulazione di invio con timeout
    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        'Segnalazione inviata',
        'Grazie per la tua segnalazione. La esamineremo al più presto.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }, 1500);
  };
  
  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };
  
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableWithoutFeedback onPress={dismissKeyboard}>
        <View style={styles.container}>
          <StatusBar style="dark" />
          <Stack.Screen options={{ headerShown: false }} />
          
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="chevron-back" size={24} color="#4A5568" />
            </TouchableOpacity>
            
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Segnala un problema</Text>
              <Text style={styles.subtitle}>Aiutaci a migliorare StudySpot</Text>
            </View>
          </View>
          
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <Animated.View
              style={[
                styles.content,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }]
                }
              ]}
            >
              {/* Sezione motivo */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Motivo della segnalazione</Text>
                <Text style={styles.sectionSubtitle}>Seleziona un motivo</Text>
                
                <View style={styles.reasonsContainer}>
                  {REASONS.map((reason) => (
                    <TouchableOpacity
                      key={reason.id}
                      style={[
                        styles.reasonCard,
                        selectedReason === reason.id && styles.reasonCardSelected
                      ]}
                      onPress={() => handleReasonSelect(reason.id)}
                    >
                      <View style={[
                        styles.reasonIconContainer,
                        selectedReason === reason.id && styles.reasonIconContainerSelected
                      ]}>
                        <Ionicons
                          name={reason.icon}
                          size={22}
                          color={selectedReason === reason.id ? '#FFFFFF' : '#3B82F6'}
                        />
                      </View>
                      <Text style={[
                        styles.reasonText,
                        selectedReason === reason.id && styles.reasonTextSelected
                      ]}>
                        {reason.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                
                {selectedReason === 'other' && (
                  <View style={styles.otherReasonContainer}>
                    <TextInput
                      style={styles.input}
                      placeholder="Specifica il motivo..."
                      value={otherReason}
                      onChangeText={setOtherReason}
                    />
                  </View>
                )}
              </View>
              
              {/* Sezione descrizione */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Dettagli</Text>
                <Text style={styles.sectionSubtitle}>Descrivi il problema nel dettaglio</Text>
                
                <View style={styles.textAreaContainer}>
                  <TextInput
                    style={styles.textArea}
                    placeholder="Fornisci quanti più dettagli possibile per aiutarci a capire il problema..."
                    multiline
                    numberOfLines={6}
                    value={description}
                    onChangeText={setDescription}
                    textAlignVertical="top"
                  />
                </View>
              </View>
              
              {/* Sezione note legali */}
              <View style={styles.noteContainer}>
                <Ionicons name="information-circle-outline" size={20} color="#718096" />
                <Text style={styles.noteText}>
                  La tua segnalazione è anonima. Utilizzeremo queste informazioni solo per migliorare il servizio.
                </Text>
              </View>
              
              {/* Pulsante di invio */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleSubmit}
                disabled={!isFormValid() || isSubmitting}
              >
                <Animated.View
                  style={[
                    styles.submitButtonContainer,
                    !isFormValid() && styles.submitButtonDisabled,
                    { transform: [{ scale: buttonScale }] }
                  ]}
                >
                  <LinearGradient
                    colors={isFormValid() ? ['#4C6EF5', '#3B82F6'] : ['#CBD5E0', '#A0AEC0']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitGradient}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <View style={styles.submitContent}>
                        <Text style={styles.submitButtonText}>Invia segnalazione</Text>
                        <Ionicons name="paper-plane-outline" size={20} color="white" />
                      </View>
                    )}
                  </LinearGradient>
                </Animated.View>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
          
          {/* Decorazioni grafiche */}
          <View style={styles.decoration1} />
          <View style={styles.decoration2} />
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  container: {
    flex: 1,
    position: 'relative',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    zIndex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F7FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  titleContainer: {
    marginBottom: 8,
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
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3748',
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#718096',
    marginBottom: 16,
  },
  reasonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  reasonCard: {
    width: (width - 50) / 2,
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reasonCardSelected: {
    backgroundColor: '#EBF8FF',
    borderColor: '#3B82F6',
  },
  reasonIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reasonIconContainerSelected: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  reasonText: {
    fontSize: 14,
    color: '#4A5568',
    fontWeight: '500',
    textAlign: 'center',
  },
  reasonTextSelected: {
    color: '#2B6CB0',
    fontWeight: '600',
  },
  otherReasonContainer: {
    marginTop: 16,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    color: '#2D3748',
  },
  textAreaContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  textArea: {
    padding: 16,
    fontSize: 16,
    color: '#2D3748',
    minHeight: 150,
  },
  noteContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F5FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#4A5568',
    marginLeft: 8,
    lineHeight: 20,
  },
  submitButtonContainer: {
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  decoration1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(66, 153, 225, 0.1)',
    zIndex: -1,
  },
  decoration2: {
    position: 'absolute',
    bottom: -50,
    left: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(49, 130, 206, 0.07)',
    zIndex: -1,
  },
});

export default ReportSpotScreen; 