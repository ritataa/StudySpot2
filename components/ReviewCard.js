import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ReviewCard = ({ review, highlight = false }) => {
  const [expanded, setExpanded] = useState(false);
  
  // Gestione della data in modo più sicuro
  const formatDate = (timestamp) => {
    if (!timestamp) return 'Data non disponibile';
    
    try {
      // Se è un timestamp di Firestore
      if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        const date = timestamp.toDate();
        return date.toLocaleDateString('it-IT', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
      
      // Se è un oggetto Date
      if (timestamp instanceof Date) {
        return timestamp.toLocaleDateString('it-IT', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }
      
      // Se è una stringa o altro
      return new Date(timestamp).toLocaleDateString('it-IT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.log('Errore nella formattazione della data:', error);
      return 'Data non disponibile';
    }
  };
  
  const formattedDate = formatDate(review.createdAt);
  
  const renderStars = (rating) => {
    const stars = [];
    const ratingValue = typeof rating === 'number' ? rating : 0;
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons 
          key={i} 
          name={i <= ratingValue ? "star" : "star-outline"} 
          size={16} 
          color={i <= ratingValue ? "#FFD700" : "#CBD5E0"} 
        />
      );
    }
    return stars;
  };
  
  const toggleExpanded = () => {
    setExpanded(!expanded);
  };
  
  // Controlla se il commento è lungo
  const isLongComment = review.comment && review.comment.length > 150;
  
  // Commento abbreviato o completo in base allo stato expanded
  const displayComment = isLongComment && !expanded 
    ? review.comment.substring(0, 150) + '...'
    : review.comment || '';
  
  const userName = review.userName || 'Utente';
  
  return (
    <View style={[
      styles.container,
      highlight && styles.highlightContainer
    ]}>
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Ionicons 
            name="person-circle" 
            size={36} 
            color={highlight ? "#3B82F6" : "#718096"} 
          />
          <View style={styles.userDetails}>
            <Text style={[
              styles.userName,
              highlight && styles.highlightText
            ]}>
              {userName}
              {highlight && <Text style={styles.youLabel}> (Tu)</Text>}
            </Text>
            <Text style={styles.date}>{formattedDate}</Text>
          </View>
        </View>
        <View style={styles.ratingContainer}>
          {renderStars(review.rating)}
        </View>
      </View>
      
      <Text style={[
        styles.comment,
        highlight && styles.highlightComment
      ]}>
        {displayComment}
      </Text>
      
      {isLongComment && (
        <TouchableOpacity 
          onPress={toggleExpanded}
          style={styles.readMoreButton}
        >
          <Text style={styles.readMoreText}>
            {expanded ? 'Mostra meno' : 'Leggi tutto'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  highlightContainer: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userDetails: {
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 2,
  },
  highlightText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  youLabel: {
    fontSize: 14,
    fontWeight: '400',
    color: '#3B82F6',
    fontStyle: 'italic',
  },
  date: {
    fontSize: 14,
    color: '#718096',
  },
  ratingContainer: {
    flexDirection: 'row',
  },
  comment: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4A5568',
  },
  highlightComment: {
    color: '#1A365D',
  },
  readMoreButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  readMoreText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
  },
});

export default ReviewCard; 