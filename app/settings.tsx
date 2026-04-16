import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../utils/StoreContext';
import { dark, light } from '../utils/theme';
import { Card, Btn, Input, WarnBanner, GoodBanner } from '../components/Ui';
import { testApiKey } from '../utils/openai';
import { SafeAreaView } from 'react-native-safe-area-context';

const MODELS = [
  { value: 'gpt-4o-mini', label: 'gpt-4o-mini — fast & affordable (recommended)' },
  { value: 'gpt-4o', label: 'gpt-4o — highest quality' },
  { value: 'gpt-4-turbo', label: 'gpt-4-turbo' },
  { value: 'gpt-3.5-turbo', label: 'gpt-3.5-turbo — fastest' },
];

export default function SettingsScreen() {
  const { store, update } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const router = useRouter();

  const [apiKey, setApiKey] = useState(store.apiKey || '');
  const [model, setModel] = useState(store.aiModel || 'gpt-4o-mini');
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState('');
  const [testing, setTesting] = useState(false);

  function handleSave() {
    update({ apiKey: apiKey.trim(), aiModel: model });
    setStatus(apiKey.trim() ? '✓ Saved — AI mode is now active.' : '✓ Saved (no key — using local generation).');
    setTimeout(() => setStatus(''), 3000);
  }

  function handleClear() {
    Alert.alert('Clear API key', 'Remove your OpenAI key?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => { setApiKey(''); update({ apiKey: '' }); setStatus('Key cleared.'); } },
    ]);
  }

  async function handleTest() {
    const key = apiKey.trim();
    if (!key) { setStatus('⚠ Enter a key first.'); return; }
    setTesting(true);
    setStatus('Testing…');
    const result = await testApiKey(key);
    setStatus(result.ok ? `✓ ${result.message}` : `⚠ ${result.message}`);
    setTesting(false);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', marginBottom: 6 }}>OpenAI API Key</Text>
          <Text style={{ color: t.muted, fontSize: 13, marginBottom: 14, lineHeight: 19 }}>
            Add your OpenAI key to generate smarter questions with GPT. Each user enters their own key — it stays on their device only.
          </Text>

          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>API KEY</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Input
                value={apiKey}
                onChangeText={setApiKey}
                placeholder="sk-..."
                secureTextEntry={!showKey}
                t={t}
              />
            </View>
            <TouchableOpacity onPress={() => setShowKey((v) => !v)}
              style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }}>
              <Text style={{ color: t.text, fontSize: 14, fontWeight: '600' }}>{showKey ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>MODEL</Text>
          {MODELS.map((m) => (
            <TouchableOpacity key={m.value} onPress={() => setModel(m.value)}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: model === m.value ? `${t.primary}22` : t.card2, borderColor: model === m.value ? t.primary : t.border, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8, gap: 10 }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: model === m.value ? t.primary : t.border, backgroundColor: model === m.value ? t.primary : 'transparent' }} />
              <Text style={{ color: t.text, fontSize: 14, flex: 1 }}>{m.label}</Text>
            </TouchableOpacity>
          ))}

          <WarnBanner message="🔑 Your key is stored only on your device and sent directly to OpenAI — never to any other server." t={t} />

          {!!status && (
            <Text style={{ color: status.startsWith('⚠') ? t.bad : t.good, fontSize: 14, marginTop: 10 }}>{status}</Text>
          )}

          <View style={{ gap: 10, marginTop: 16 }}>
            <Btn label="Save settings" onPress={handleSave} t={t} />
            <Btn label={testing ? 'Testing…' : 'Test connection'} onPress={handleTest} variant="ghost" disabled={testing} t={t} />
            {!!store.apiKey && <Btn label="Clear API key" onPress={handleClear} variant="bad" t={t} />}
          </View>
        </Card>

        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', marginBottom: 10 }}>Appearance</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['dark', 'light'] as const).map((theme) => (
              <TouchableOpacity key={theme} onPress={() => update({ theme })}
                style={{ flex: 1, padding: 12, borderRadius: 10, backgroundColor: store.theme === theme ? `${t.primary}22` : t.card2, borderWidth: 1, borderColor: store.theme === theme ? t.primary : t.border, alignItems: 'center' }}>
                <Text style={{ fontSize: 22 }}>{theme === 'dark' ? '🌙' : '☀️'}</Text>
                <Text style={{ color: store.theme === theme ? t.primary : t.text, fontWeight: '600', marginTop: 4, textTransform: 'capitalize' }}>{theme}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', marginBottom: 10 }}>Data</Text>
          <Text style={{ color: t.muted, fontSize: 13, marginBottom: 14 }}>All your notes, questions, and history are stored locally on your device.</Text>
          <Btn label="Clear all data" variant="bad" onPress={() => {
            Alert.alert('Clear all data', 'This will remove all sources, history, and favorites. This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Clear everything', style: 'destructive', onPress: () => { update({ sources: [], selectedSourceIds: [], selectedSectionIds: {}, favorites: [], history: [], flash: {}, apiKey: '', aiModel: 'gpt-4o-mini' }); router.back(); } },
            ]);
          }} t={t} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
