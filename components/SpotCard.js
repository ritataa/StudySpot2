import React from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const SpotCard = ({ spot, onPress }) => {
  const navigation = useNavigation();

  const renderFeatureBadges = () => {
    const featureIcons = {
      'wifi': { name: 'wifi', label: 'Wi-Fi' },
      'quiet': { name: 'volume-low', label: 'Silenzioso' },
      'outlets': { name: 'power', label: 'Prese' },
      'indoor': { name: 'home', label: 'Al chiuso' },
      'outdoor': { name: 'leaf', label: 'All\'aperto' },
      'coffee': { name: 'cafe', label: 'Caffè' },
      'free': { name: 'cash-outline', label: 'Gratuito' },
      '24h': { name: 'time', label: '24 ore' },
      'group-friendly': { name: 'people', label: 'Gruppi' },
    };

    if (!spot.features || !Array.isArray(spot.features) || spot.features.length === 0) {
      return (
        <View style={styles.featuresContainer}>
          <View style={styles.featureBadge}>
            <Text style={styles.featureText}>Nessuna caratteristica</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.featuresContainer}>
        {spot.features.slice(0, 3).map((feature, index) => (
          <View key={index} style={styles.featureBadge}>
            <Ionicons name={featureIcons[feature]?.name || 'checkmark'} size={12} color="#555" />
            <Text style={styles.featureText}>{featureIcons[feature]?.label || feature}</Text>
          </View>
        ))}
        {spot.features.length > 3 && (
          <View style={styles.featureBadge}>
            <Text style={styles.featureText}>+{spot.features.length - 3}</Text>
          </View>
        )}
      </View>
    );
  };

  const handlePress = () => {
    navigation.navigate('SpotDetailScreen', { 
      spotId: spot.id
    });
  };

  return (
    <TouchableOpacity style={styles.card} onPress={handlePress}>
      <Image
        source={{ uri: spot.imageUrl || 'https://via.placeholder.com/150' }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{spot.name || 'Spot senza nome'}</Text>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.rating}>
              {typeof spot.rating === 'number' ? spot.rating.toFixed(1) : 'N/D'}
            </Text>
          </View>
        </View>
        <Text style={styles.location} numberOfLines={1}>{spot.location || 'Posizione non specificata'}</Text>
        {renderFeatureBadges()}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 150,
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rating: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  location: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  featureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 6,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 10,
    color: '#555',
    marginLeft: 2,
  },
});

export default SpotCard; 