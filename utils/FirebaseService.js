// utils/FirebaseService.js
import { auth, firestore, storage } from './firebaseSetup';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider
} from 'firebase/auth';
import {
  collection, doc, setDoc, getDoc, getDocs, addDoc, updateDoc,
  arrayUnion, arrayRemove, serverTimestamp, query, where, deleteDoc
} from 'firebase/firestore';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

WebBrowser.maybeCompleteAuthSession();
const provider = new GoogleAuthProvider();

/**
 * Classe con metodi di convenienza per Auth e Firestore
 */
class FirebaseService {
  // ------------------ AUTENTICAZIONE ------------------

  static async registerUser(fullName, email, password) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // Crea il profilo utente in Firestore
      await setDoc(doc(firestore, 'users', uid), {
        fullName,
        email,
        createdAt: serverTimestamp()
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async loginUser(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async logoutUser() {
    try {
      await signOut(auth);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static getCurrentUser() {
    return auth.currentUser;
  }

  static onAuthStateChanged(callback) {
    return onAuthStateChanged(auth, callback);
  }

  static async getUserProfile(userId) {
    try {
      const docRef = doc(firestore, 'users', userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { success: true, data: docSnap.data() };
      } else {
        return { success: false, error: 'Profilo utente non trovato' };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Crea o aggiorna un profilo utente in Firestore
   * @param {Object} userData - Dati utente da salvare
   * @param {string} userData.uid - ID utente
   * @param {string} userData.email - Email utente
   * @param {string} userData.firstName - Nome utente
   * @param {string} userData.lastName - Cognome utente
   * @param {string} userData.displayName - Nome visualizzato
   * @param {Date} userData.createdAt - Data di creazione
   * @returns {Promise<Object>} - Risultato dell'operazione
   */
  static async createUserProfile(userData) {
    try {
      const { uid, ...profileData } = userData;
      
      // Verifica che l'uid sia presente
      if (!uid) {
        return { success: false, error: 'ID utente mancante' };
      }
      
      // Salva o aggiorna il profilo in Firestore
      await setDoc(doc(firestore, 'users', uid), {
        ...profileData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
      
      return { success: true, data: userData };
    } catch (error) {
      console.error('Errore nella creazione del profilo utente:', error);
      return { success: false, error: error.message };
    }
  }

  // --------------------- SPOT -------------------------

  static async getSpots() {
    try {
      const querySnapshot = await getDocs(collection(firestore, 'spots'));
      const spots = querySnapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      return { success: true, data: spots };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async getSpotById(spotId) {
    try {
      const docRef = doc(firestore, 'spots', spotId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const spotData = docSnap.data();
        
        // Gestisci il campo createdAt in modo che funzioni con entrambi i formati (Timestamp Firestore e ISO String)
        let formattedCreatedAt = null;
        if (spotData.createdAt) {
          // Se è un Timestamp di Firestore con metodo toDate()
          if (typeof spotData.createdAt.toDate === 'function') {
            formattedCreatedAt = spotData.createdAt.toDate();
          } 
          // Se è già una data (oggetto Date o stringa ISO)
          else {
            formattedCreatedAt = spotData.createdAt;
          }
        }
        
        return {
          success: true,
          data: {
            id: docSnap.id,
            ...spotData,
            createdAt: formattedCreatedAt
          }
        };
      }
      return { success: false, error: 'Spot non trovato' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async addSpot(spotData) {
    try {
      const spotsRef = collection(firestore, 'spots');
      
      // Crea una copia dei dati per evitare modifiche indesiderate
      const processedData = { ...spotData };
      
      // Assicurati che le coordinate siano in un formato valido per Firestore
      if (processedData.coordinates) {
        processedData.coordinates = {
          latitude: parseFloat(processedData.coordinates.latitude),
          longitude: parseFloat(processedData.coordinates.longitude)
        };
        
        console.log("Coordinate processate prima del salvataggio:", processedData.coordinates);
      }
      
      // Usa serverTimestamp() per avere un Timestamp Firestore coerente
      const fullSpotData = {
        ...processedData,
        createdAt: serverTimestamp(),
      };
      
      const docRef = await addDoc(spotsRef, fullSpotData);
      
      // Include le coordinate processate nei dati di ritorno
      return {
        success: true,
        data: { 
          id: docRef.id, 
          ...processedData
        }
      };
    } catch (error) {
      console.error("Errore durante l'aggiunta dello spot:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  static async addReview(reviewData) {
    try {
      // Controlla se l'utente ha già recensito questo spot
      const hasReviewedResult = await this.hasUserReviewedSpot(reviewData.userId, reviewData.spotId);
      
      if (hasReviewedResult.success && hasReviewedResult.exists) {
        return {
          success: false,
          error: 'Hai già recensito questo spot'
        };
      }
      
      const reviewsRef = collection(firestore, 'reviews');
      const docRef = await addDoc(reviewsRef, {
        ...reviewData,
        createdAt: serverTimestamp()
      });
      
      // Aggiorna il rating dello spot
      await this.updateSpotRating(reviewData.spotId, reviewData.rating);
      
      return {
        success: true,
        data: { id: docRef.id, ...reviewData }
      };
    } catch (error) {
      console.error("Errore durante l'aggiunta della recensione:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  static async getReviewsBySpotId(spotId) {
    try {
      const q = query(collection(firestore, 'reviews'), where('spotId', '==', spotId));
      const snap = await getDocs(q);
      const reviews = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      return { success: true, data: reviews };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // --------------------- FAVORITI ----------------------

  /**
   * Controlla se uno spot è tra i preferiti dell'utente
   * @param {string} spotId - ID dello spot da controllare
   * @returns {Promise<Object>} - Risultato dell'operazione
   */
  static async isSpotFavorite(spotId) {
    try {
      const user = auth.currentUser;
      if (!user) return { success: false, error: 'Utente non autenticato', isFavorite: false };

      // Cerca nella collezione favorites
      const favoritesRef = collection(firestore, 'favorites');
      const q = query(
        favoritesRef,
        where('userId', '==', user.uid),
        where('spotId', '==', spotId)
      );
      
      const querySnapshot = await getDocs(q);
      const isFavorite = !querySnapshot.empty;
      
      return { success: true, isFavorite };
    } catch (error) {
      console.error('Errore nel controllo dei preferiti:', error);
      return { success: false, error: error.message, isFavorite: false };
    }
  }

  /**
   * Aggiorna lo stato di un preferito (aggiunge o rimuove)
   * @param {string} userId - ID dell'utente
   * @param {string} spotId - ID dello spot
   * @param {boolean} isFavorite - Se true aggiunge ai preferiti, se false rimuove
   * @returns {Promise<Object>} - Risultato dell'operazione
   */
  static async updateFavorite(userId, spotId, isFavorite) {
    try {
      if (!userId) {
        userId = auth.currentUser?.uid;
      }
      
      if (!userId) {
        return { success: false, error: 'Utente non autenticato' };
      }

      const favoritesRef = collection(firestore, 'favorites');
      const q = query(
        favoritesRef,
        where('userId', '==', userId),
        where('spotId', '==', spotId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (isFavorite) {
        // Aggiungi ai preferiti se non esiste già
        if (querySnapshot.empty) {
          await addDoc(favoritesRef, {
            userId,
            spotId,
            createdAt: serverTimestamp()
          });
        }
      } else {
        // Rimuovi dai preferiti se esiste
        querySnapshot.forEach(async (docSnapshot) => {
          await deleteDoc(doc(firestore, 'favorites', docSnapshot.id));
        });
      }
      
      return { success: true };
    } catch (error) {
      console.error('Errore nell\'aggiornamento dei preferiti:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Ottiene tutti gli ID degli spot preferiti di un utente
   * @param {string} userId - ID dell'utente
   * @returns {Promise<Object>} - Risultato dell'operazione con gli ID degli spot preferiti
   */
  static async getUserFavorites(userId) {
    try {
      if (!userId) {
        userId = auth.currentUser?.uid;
      }
      
      if (!userId) {
        return { success: false, error: 'Utente non autenticato' };
      }

      const favoritesRef = collection(firestore, 'favorites');
      const q = query(favoritesRef, where('userId', '==', userId));
      
      const querySnapshot = await getDocs(q);
      const favoriteIds = [];
      
      querySnapshot.forEach((doc) => {
        favoriteIds.push(doc.data().spotId);
      });
      
      return { success: true, data: favoriteIds };
    } catch (error) {
      console.error('Errore nel recupero dei preferiti:', error);
      return { success: false, error: error.message };
    }
  }

  // ---------------- GOOGLE LOGIN (facoltativo) ----------

  static async signInWithGoogle() {
    try {
      const [request, response, promptAsync] = Google.useAuthRequest({
        expoClientId: '1086424131583-e9htaahm0c7gjc6jlg9tgb40e0aqtngr.apps.googleusercontent.com',
        iosClientId: '56335476604-1a31or2f4g5dtcij162pa2qtgvvo8rts.apps.googleusercontent.com'
      });
      const result = await promptAsync();
      if (result?.type === 'success') {
        return { success: true };
      }
      return { success: false, error: 'Login annullato' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async signInWithEmail(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async registerWithEmail(email, password) {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async logout() {
    try {
      await auth.signOut();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ---------------------------------------------------------------------------
  //                               FAVORITES
  // ---------------------------------------------------------------------------
  /**
   * Esempio di toggle preferiti con collezione "favorites"
   */
  static async toggleFavorite(spotId, userId) {
    const favRef = doc(firestore, 'favorites', `${userId}_${spotId}`);
    const favDoc = await getDoc(favRef);

    if (favDoc.exists()) {
      await deleteDoc(favRef);
      return false; // rimosso dai preferiti
    } else {
      await setDoc(favRef, {
        spotId,
        userId,
        createdAt: new Date(),
      });
      return true; // aggiunto ai preferiti
    }
  }

  static async getFavorites(userId) {
    const qFav = query(
      collection(firestore, 'favorites'),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(qFav);
    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  }

  // Metodo per caricare immagini usando expo-file-system invece di Firebase Storage
  static async uploadImage(uri) {
    try {
      // Importiamo FileSystem a tempo di esecuzione per evitare problemi di importazione
      const FileSystem = await import('expo-file-system');
      
      // Verifica se è un uri valido
      if (!uri || typeof uri !== 'string') {
        throw new Error('URI non valido per il caricamento');
      }
      
      // Crea directory per le immagini se non esiste
      const imagesDir = FileSystem.documentDirectory + 'study_spot_images/';
      const dirInfo = await FileSystem.getInfoAsync(imagesDir);
      if (!dirInfo.exists) {
        console.log("Directory immagini non esiste, creazione in corso...");
        await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
      }
      
      // Genera un nome file univoco
      const fileName = `image_${Date.now()}.jpg`;
      const fileUri = imagesDir + fileName;
      
      // Copia l'immagine dalla galleria alla directory dell'app
      await FileSystem.copyAsync({
        from: uri,
        to: fileUri
      });
      
      console.log("Immagine salvata localmente:", fileUri);
      
      // Ritorna l'URI del file salvato
      return fileUri;
    } catch (error) {
      console.error("Errore durante il salvataggio dell'immagine:", error);
      throw error;
    }
  }

  /**
   * Verifica se un utente ha già recensito uno spot specifico
   * @param {string} userId - ID dell'utente
   * @param {string} spotId - ID dello spot
   * @returns {Promise<Object>} - Risultato della verifica con flag exists e reviewId
   */
  static async hasUserReviewedSpot(userId, spotId) {
    try {
      if (!userId || !spotId) {
        return { 
          success: false, 
          error: 'ID utente o ID spot mancanti',
          exists: false
        };
      }
      
      const reviewsRef = collection(firestore, 'reviews');
      const q = query(
        reviewsRef,
        where('userId', '==', userId),
        where('spotId', '==', spotId)
      );
      
      const querySnapshot = await getDocs(q);
      const exists = !querySnapshot.empty;
      
      return {
        success: true,
        exists,
        reviewId: exists ? querySnapshot.docs[0].id : null
      };
    } catch (error) {
      console.error('Errore nel controllo delle recensioni:', error);
      return {
        success: false,
        error: error.message,
        exists: false
      };
    }
  }
  
  /**
   * Ottiene la recensione di un utente per uno spot specifico
   * @param {string} userId - ID dell'utente
   * @param {string} spotId - ID dello spot
   * @returns {Promise<Object>} - Risultato dell'operazione con i dati della recensione
   */
  static async getUserReviewForSpot(userId, spotId) {
    try {
      if (!userId || !spotId) {
        return { success: false, error: 'ID utente o ID spot mancanti' };
      }
      
      const reviewsRef = collection(firestore, 'reviews');
      const q = query(
        reviewsRef,
        where('userId', '==', userId),
        where('spotId', '==', spotId)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        return { 
          success: true, 
          exists: false, 
          data: null 
        };
      }
      
      const reviewDoc = querySnapshot.docs[0];
      return {
        success: true,
        exists: true,
        data: {
          id: reviewDoc.id,
          ...reviewDoc.data()
        }
      };
    } catch (error) {
      console.error('Errore nel recupero della recensione:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Aggiorna il rating di uno spot
  static async updateSpotRating(spotId, newRating, reviewCount = 1) {
    try {
      const spotRef = doc(firestore, 'spots', spotId);
      const spotSnapshot = await getDoc(spotRef);
      
      if (spotSnapshot.exists()) {
        const spotData = spotSnapshot.data();
        
        // Calcola il nuovo rating medio
        const currentRating = spotData.rating || 0;
        const currentReviewCount = spotData.reviewCount || 0;
        
        const totalRating = (currentRating * currentReviewCount) + newRating;
        const updatedReviewCount = currentReviewCount + reviewCount;
        const updatedRating = totalRating / updatedReviewCount;
        
        // Aggiorna lo spot
        await updateDoc(spotRef, {
          rating: updatedRating,
          reviewCount: updatedReviewCount
        });
        
        return {
          success: true,
          data: { 
            rating: updatedRating, 
            reviewCount: updatedReviewCount 
          }
        };
      } else {
        return {
          success: false,
          error: 'Spot non trovato'
        };
      }
    } catch (error) {
      console.error("Errore durante l'aggiornamento del rating:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default FirebaseService;