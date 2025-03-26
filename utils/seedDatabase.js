import AsyncStorage from '@react-native-async-storage/async-storage';
import FirebaseService from './FirebaseService';

// Array di spot per il database
const spotsData = [
  {
    name: "Biblioteca Comunale Centrale",
    location: "Via dei Libri 34, Milano",
    description: "Biblioteca storica con sale di lettura spaziose, connessione Wi-Fi gratuita e un'ampia collezione di libri. L'ambiente è silenzioso e ideale per lo studio prolungato.",
    rating: 4.7,
    features: ["wifi", "quiet", "indoor", "free", "outlets"],
    imageUrl: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4642,
      longitude: 9.1915
    }
  },
  {
    name: "Coffee Lab",
    location: "Corso Garibaldi 12, Milano",
    description: "Caffetteria moderna con atmosfera rilassata, ottimo caffè e tavoli spaziosi. Wi-Fi veloce e prese elettriche disponibili a ogni tavolo. Perfetto per sessioni di studio con un buon sottofondo musicale.",
    rating: 4.2,
    features: ["wifi", "coffee", "indoor", "outlets"],
    imageUrl: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4781,
      longitude: 9.1861
    }
  },
  {
    name: "Coworking Innovazione",
    location: "Via Tortona 56, Milano",
    description: "Spazio di coworking con postazioni dedicate allo studio, sale riunioni prenotabili e un'area relax. Ambiente professionale ma informale, ideale per studenti universitari e giovani professionisti.",
    rating: 4.5,
    features: ["wifi", "quiet", "indoor", "outlets", "coffee", "group-friendly"],
    imageUrl: "https://images.unsplash.com/photo-1517502884422-41eaead166d4?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4534,
      longitude: 9.1655
    }
  },
  {
    name: "Giardino degli Studi",
    location: "Parco Sempione, Milano",
    description: "Area all'aperto con tavoli e panchine, immersa nel verde del parco. Ottima per studiare nelle belle giornate, con una vista rilassante e aria fresca.",
    rating: 4.0,
    features: ["outdoor", "free", "quiet"],
    imageUrl: "https://images.unsplash.com/photo-1519331379826-f10be5486c6f?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4720,
      longitude: 9.1737
    }
  },
  {
    name: "Università Statale - Aula Studio",
    location: "Via Festa del Perdono 7, Milano",
    description: "Aula studio universitaria aperta agli studenti di tutti gli atenei. Ambiente silenzioso, ampio spazio e Wi-Fi universitario. Disponibile anche nei fine settimana.",
    rating: 4.8,
    features: ["wifi", "quiet", "indoor", "free", "outlets"],
    imageUrl: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4607,
      longitude: 9.1955
    }
  },
  {
    name: "TechHub Milano",
    location: "Via Brera 28, Milano",
    description: "Spazio tecnologico con postazioni ergonomiche, connessione ultra-veloce e ambiente stimolante. Frequentato da studenti di informatica e professionisti tech.",
    rating: 4.6,
    features: ["wifi", "indoor", "outlets", "24h", "coffee"],
    imageUrl: "https://images.unsplash.com/photo-1498409785966-ab341407de6e?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4718,
      longitude: 9.1875
    }
  },
  {
    name: "Biblioteca di Architettura",
    location: "Via Ampère 2, Milano",
    description: "Biblioteca specializzata in architettura e design con tavoli ampi, luce naturale e una collezione impressionante di volumi tecnici e riviste internazionali.",
    rating: 4.4,
    features: ["wifi", "quiet", "indoor", "free"],
    imageUrl: "https://images.unsplash.com/photo-1556244573-c3686c0f0e78?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4788,
      longitude: 9.2256
    }
  },
  {
    name: "Social Study Café",
    location: "Viale Padova 40, Milano",
    description: "Caffetteria progettata specificamente per lo studio di gruppo con tavoli condivisi, lavagne disponibili e un'atmosfera che favorisce la collaborazione. Eventi settimanali per networking.",
    rating: 4.1,
    features: ["wifi", "coffee", "indoor", "outlets", "group-friendly"],
    imageUrl: "https://images.unsplash.com/photo-1521017432531-fbd92d768814?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4930,
      longitude: 9.2212
    }
  },
  {
    name: "Medialab",
    location: "Via Palermo 15, Milano",
    description: "Centro多媒体 con computer, software specializzati e spazi per progetti creativi. Ideale per studenti di design,多媒体 e comunicazione.",
    rating: 4.3,
    features: ["wifi", "quiet", "indoor", "outlets", "group-friendly"],
    imageUrl: "https://images.unsplash.com/photo-1593642532009-6ba71e22f468?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4746,
      longitude: 9.1850
    }
  },
  {
    name: "Study Garden",
    location: "Viale Monte Nero 56, Milano",
    description: "Un innovativo spazio ibrido con area interna e giardino esterno attrezzato. Offre zone silenzioso e zone per la conversazione, con caffetteria bio e snack salutari.",
    rating: 4.5,
    features: ["wifi", "coffee", "indoor", "outdoor", "outlets", "quiet"],
    imageUrl: "https://images.unsplash.com/photo-1604328698692-f76ea9498e76?q=80&w=1000",
    reviews: [],
    coordinates: {
      latitude: 45.4542,
      longitude: 9.2094
    }
  }
];

// Funzione per verificare se il database è già stato popolato
export const checkAndSeedDatabase = async () => {
  try {
    // Controlla se il database è già stato popolato
    const hasSeeded = await AsyncStorage.getItem('dbSeeded');
    
    if (hasSeeded !== 'true') {
      console.log('Inizializzazione del database...');
      
      // Prima controlla quanti spot ci sono già nel database
      const result = await FirebaseService.getSpots();
      
      // Se ci sono già 10 o più spot, assumiamo che il database sia già stato popolato
      if (result.success && result.data && result.data.length >= 10) {
        console.log('Il database sembra già popolato. Salto il seeding.');
        await AsyncStorage.setItem('dbSeeded', 'true');
        return;
      }
      
      // Popola il database con gli spot
      let addedCount = 0;
      
      for (const spot of spotsData) {
        try {
          const result = await FirebaseService.addSpot(spot);
          if (result.success) {
            addedCount++;
            console.log(`Spot aggiunto: ${spot.name}`);
          }
        } catch (error) {
          console.error(`Errore nell'aggiungere ${spot.name}:`, error);
        }
      }
      
      console.log(`Database popolato con successo! Aggiunti ${addedCount} spot.`);
      
      // Imposta il flag per indicare che il database è stato popolato
      await AsyncStorage.setItem('dbSeeded', 'true');
    } else {
      console.log('Il database è già stato popolato.');
    }
  } catch (error) {
    console.error('Errore durante il seeding del database:', error);
  }
};

// Funzione per resettare il flag di seeding (utile per debug)
export const resetSeedFlag = async () => {
  try {
    await AsyncStorage.removeItem('dbSeeded');
    console.log('Flag di seeding resettato. Il database verrà ripopolato al prossimo avvio.');
  } catch (error) {
    console.error('Errore nel resettare il flag di seeding:', error);
  }
}; 