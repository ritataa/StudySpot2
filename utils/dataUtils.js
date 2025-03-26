import { spots } from '../data/spots';
import { reviews } from '../data/reviews';
import { flags } from '../data/flags';
import { users } from '../data/users';

/**
 * Ottiene tutti gli spot disponibili
 * @returns {Array} Array di spot
 */
export const getAllSpots = () => {
  return [...spots];
};

/**
 * Trova uno spot specifico per ID
 * @param {string} id - ID dello spot da trovare
 * @returns {Object|null} Lo spot trovato o null
 */
export const getSpotById = (id) => {
  return spots.find(spot => spot.id === id) || null;
};

/**
 * Ottiene le recensioni per uno spot specifico
 * @param {string} spotId - ID dello spot
 * @returns {Array} Array di recensioni
 */
export const getReviewsBySpotId = (spotId) => {
  return reviews.filter(review => review.spotId === spotId);
};

/**
 * Aggiunge una nuova recensione
 * @param {Object} reviewData - Dati della nuova recensione
 * @returns {Object} La recensione aggiunta
 */
export const addReview = (reviewData) => {
  const newReview = {
    id: (reviews.length + 1).toString(),
    date: new Date().toISOString().split('T')[0],
    ...reviewData
  };
  
  reviews.push(newReview);
  return newReview;
};

/**
 * Aggiunge una nuova segnalazione
 * @param {Object} flagData - Dati della nuova segnalazione
 * @returns {Object} La segnalazione aggiunta
 */
export const addFlag = (flagData) => {
  const newFlag = {
    id: (flags.length + 1).toString(),
    status: 'pending',
    date: new Date().toISOString().split('T')[0],
    ...flagData
  };
  
  flags.push(newFlag);
  return newFlag;
};

/**
 * Aggiunge un nuovo spot
 * @param {Object} spotData - Dati del nuovo spot
 * @returns {Object} Lo spot aggiunto
 */
export const addSpot = (spotData) => {
  const newSpot = {
    id: (spots.length + 1).toString(),
    rating: 0,
    reviews: [],
    ...spotData
  };
  
  spots.push(newSpot);
  return newSpot;
};

/**
 * Ottiene l'utente attualmente loggato (simulato)
 * @returns {Object} Dati dell'utente loggato
 */
export const getCurrentUser = () => {
  // Simuliamo un utente loggato
  return users[0];
};

/**
 * Aggiorna la lista dei preferiti di un utente
 * @param {string} userId - ID dell'utente
 * @param {string} spotId - ID dello spot
 * @param {boolean} isFavorite - true per aggiungere, false per rimuovere
 * @returns {boolean} Esito dell'operazione
 */
export const updateFavorite = (userId, spotId, isFavorite) => {
  const user = users.find(u => u.id === userId);
  if (!user) return false;
  
  if (isFavorite) {
    if (!user.favoriteSpots.includes(spotId)) {
      user.favoriteSpots.push(spotId);
    }
  } else {
    user.favoriteSpots = user.favoriteSpots.filter(id => id !== spotId);
  }
  
  return true;
}; 