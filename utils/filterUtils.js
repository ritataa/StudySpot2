/**
 * Filtra gli spot in base ai criteri forniti
 * @param {Array} spots - Array di spot da filtrare
 * @param {Object} filters - Criteri di filtro (features, searchText)
 * @returns {Array} - Array di spot filtrati
 */
export const filterSpots = (spots, filters) => {
  if (!filters || Object.keys(filters).length === 0) {
    return spots;
  }

  return spots.filter(spot => {
    // Filtro per testo di ricerca (nome o posizione)
    if (filters.searchText && filters.searchText.trim() !== '') {
      const searchText = filters.searchText.toLowerCase();
      const nameMatch = spot.name.toLowerCase().includes(searchText);
      const locationMatch = spot.location.toLowerCase().includes(searchText);
      
      if (!nameMatch && !locationMatch) {
        return false;
      }
    }

    // Filtro per caratteristiche
    if (filters.features && filters.features.length > 0) {
      for (const feature of filters.features) {
        if (!spot.features.includes(feature)) {
          return false;
        }
      }
    }

    // Filtro per valutazione minima
    if (filters.minRating && typeof filters.minRating === 'number') {
      if (spot.rating < filters.minRating) {
        return false;
      }
    }

    return true;
  });
};

/**
 * Cerca gli spot in base a un testo
 * @param {Array} spots - Array di spot in cui cercare
 * @param {string} searchText - Testo di ricerca
 * @returns {Array} - Spot corrispondenti alla ricerca
 */
export const searchSpots = (spots, searchText) => {
  if (!searchText || searchText.trim() === '') {
    return spots;
  }

  const text = searchText.toLowerCase();
  return spots.filter(spot => 
    spot.name.toLowerCase().includes(text) || 
    spot.location.toLowerCase().includes(text) ||
    spot.description.toLowerCase().includes(text)
  );
};

/**
 * Ottiene tutte le possibili caratteristiche disponibili tra gli spot
 * @param {Array} spots - Array di spot
 * @returns {Array} - Array di caratteristiche uniche
 */
export const getAllFeatures = (spots) => {
  const featuresSet = new Set();
  
  if (spots && Array.isArray(spots)) {
    spots.forEach(spot => {
      if (spot && spot.features && Array.isArray(spot.features)) {
        spot.features.forEach(feature => featuresSet.add(feature));
      }
    });
  }
  
  return Array.from(featuresSet);
}; 