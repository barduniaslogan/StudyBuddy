import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from '../utils/StoreContext';
import { SessionProvider } from './_session';
import { dark, light } from '../utils/theme';

function RootLayout() {
  const { store } = useStore();
  const t = store.theme === 'light' ? light : dark;
  return (
    <>
      <StatusBar style={store.theme === 'light' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="review" options={{ presentation: 'modal', headerShown: true, title: 'Review Questions', headerStyle: { backgroundColor: t.card }, headerTintColor: t.text }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal', headerShown: true, title: 'Settings', headerStyle: { backgroundColor: t.card }, headerTintColor: t.text }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <StoreProvider>
      <SessionProvider>
        <RootLayout />
      </SessionProvider>
    </StoreProvider>
  );
}
