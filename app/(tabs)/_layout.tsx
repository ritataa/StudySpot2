import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: '#3B82F6',
      tabBarInactiveTintColor: '#718096',
      tabBarShowLabel: true,
      tabBarStyle: {
        height: 60,
        paddingBottom: 10
      }
    }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
          headerShown: false
        }}
      />
      <Tabs.Screen
        name="FavoritesScreen"
        options={{
          title: 'Preferiti',
          tabBarIcon: ({ color }) => <Ionicons name="heart" size={24} color={color} />,
          headerShown: false
        }}
      />
      <Tabs.Screen
        name="AddSpot"
        options={{
          title: 'Aggiungi',
          tabBarIcon: ({ color }) => <Ionicons name="add-circle" size={28} color={color} />,
          headerShown: false
        }}
      />
    </Tabs>
  );
}