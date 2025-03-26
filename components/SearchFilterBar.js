import React, { useState } from 'react';
import { StyleSheet, View, TextInput, TouchableOpacity, Modal, Text, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SearchFilterBar = ({ onSearch, onApplyFilters, availableFeatures = [] }) => {
  const [searchText, setSearchText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [minRating, setMinRating] = useState(0);

  const handleSearch = (text) => {
    setSearchText(text);
    onSearch(text);
  };

  const handleFilterPress = () => {
    setModalVisible(true);
  };

  const handleApplyFilters = () => {
    const filters = {
      features: selectedFeatures,
      minRating,
    };
    onApplyFilters(filters);
    setModalVisible(false);
  };

  const handleResetFilters = () => {
    setSelectedFeatures([]);
    setMinRating(0);
    onApplyFilters({});
    setModalVisible(false);
  };

  const toggleFeature = (feature) => {
    setSelectedFeatures(prev => {
      if (prev.includes(feature)) {
        return prev.filter(f => f !== feature);
      } else {
        return [...prev, feature];
      }
    });
  };

  const renderRatingButtons = () => {
    const ratings = [1, 2, 3, 4, 5];
    return (
      <View style={styles.ratingContainer}>
        {ratings.map(rating => (
          <TouchableOpacity
            key={rating}
            style={[
              styles.ratingButton,
              minRating === rating && styles.ratingButtonSelected
            ]}
            onPress={() => setMinRating(minRating === rating ? 0 : rating)}
          >
            <Text style={styles.ratingText}>{rating}+</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const featureLabels = {
    'wifi': 'Wi-Fi',
    'quiet': 'Silenzioso',
    'outlets': 'Prese',
    'indoor': 'Al chiuso',
    'outdoor': 'All\'aperto',
    'coffee': 'Caffè',
    'free': 'Gratuito',
    '24h': '24 ore',
    'group-friendly': 'Gruppi'
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="Cerca per nome o posizione..."
          value={searchText}
          onChangeText={handleSearch}
        />
        <TouchableOpacity 
          style={[styles.filterButton, selectedFeatures.length > 0 && styles.filterButtonActive]} 
          onPress={handleFilterPress}
        >
          <Ionicons name="options" size={20} color={selectedFeatures.length > 0 ? "#fff" : "#666"} />
        </TouchableOpacity>
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtri</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.sectionTitle}>Valutazione minima</Text>
              {renderRatingButtons()}

              <Text style={styles.sectionTitle}>Caratteristiche</Text>
              <View style={styles.featureGrid}>
                {availableFeatures.map((feature) => (
                  <TouchableOpacity
                    key={feature}
                    style={[
                      styles.featureButton,
                      selectedFeatures.includes(feature) && styles.featureButtonSelected
                    ]}
                    onPress={() => toggleFeature(feature)}
                  >
                    <Text 
                      style={[
                        styles.featureButtonText,
                        selectedFeatures.includes(feature) && styles.featureButtonTextSelected
                      ]}
                    >
                      {featureLabels[feature] || feature}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.resetButton} onPress={handleResetFilters}>
                <Text style={styles.resetButtonText}>Reimposta</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={handleApplyFilters}>
                <Text style={styles.applyButtonText}>Applica</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  filterButtonActive: {
    backgroundColor: '#4b7bec',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
    height: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  ratingButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  ratingButtonSelected: {
    backgroundColor: '#4b7bec',
  },
  ratingText: {
    fontWeight: 'bold',
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  featureButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginRight: 8,
    marginBottom: 8,
  },
  featureButtonSelected: {
    backgroundColor: '#4b7bec',
  },
  featureButtonText: {
    color: '#333',
  },
  featureButtonTextSelected: {
    color: '#fff',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  resetButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    flex: 1,
    marginRight: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    fontWeight: 'bold',
  },
  applyButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#4b7bec',
    flex: 1,
    marginLeft: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default SearchFilterBar; 