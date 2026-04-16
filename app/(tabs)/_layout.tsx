import { Tabs } from 'expo-router';
import { useStore } from '../../utils/StoreContext';
import { dark, light } from '../../utils/theme';
import { Text } from 'react-native';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: focused ? 22 : 20, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>;
}

export default function TabLayout() {
  const { store } = useStore();
  const t = store.theme === 'light' ? light : dark;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border },
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Study', tabBarIcon: ({ focused }) => <TabIcon emoji="📚" focused={focused} /> }} />
      <Tabs.Screen name="quiz" options={{ title: 'Quiz', tabBarIcon: ({ focused }) => <TabIcon emoji="✏️" focused={focused} /> }} />
      <Tabs.Screen name="flash" options={{ title: 'Cards', tabBarIcon: ({ focused }) => <TabIcon emoji="🃏" focused={focused} /> }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved', tabBarIcon: ({ focused }) => <TabIcon emoji="⭐" focused={focused} /> }} />
      <Tabs.Screen name="results" options={{ title: 'Results', tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} /> }} />
    </Tabs>
  );
}
