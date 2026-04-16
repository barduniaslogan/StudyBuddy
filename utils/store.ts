import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppStore } from './types';

const STORAGE_KEY = 'studybuddy:v2';

export function defaultStore(): AppStore {
  return {
    theme: 'dark',
    sources: [],
    selectedSourceIds: [],
    selectedSectionIds: {},
    favorites: [],
    history: [],
    flash: {},
    apiKey: '',
    aiModel: 'gpt-4o-mini',
  };
}

export async function loadStore(): Promise<AppStore> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStore();
    return { ...defaultStore(), ...JSON.parse(raw) };
  } catch {
    return defaultStore();
  }
}

export async function saveStore(store: AppStore): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // fail silently
  }
}
