import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../utils/StoreContext';
import { useSession } from '../_session';
import { dark, light } from '../../utils/theme';
import { Card, Btn, Badge } from '../../components/Ui';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SavedScreen() {
  const { store, update } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const { startSession } = useSession();
  const router = useRouter();

  const TYPE_LABELS: Record<string, string> = { mcq: 'MCQ', short: 'Short', fill: 'Fill', tf: 'T/F', calc: 'Calc' };

  function removeFav(idx: number) {
    const updated = store.favorites.filter((_, i) => i !== idx);
    update({ favorites: updated });
  }

  function clearFavs() {
    Alert.alert('Clear favorites', 'Remove all saved questions?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => update({ favorites: [] }) },
    ]);
  }

  function quizFavs() {
    if (!store.favorites.length) { Alert.alert('No favorites yet.'); return; }
    startSession(store.favorites.slice());
    router.push('/(tabs)/quiz');
  }

  function clearHistory() {
    Alert.alert('Clear history', 'Remove all session history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => update({ history: [] }) },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Favorites */}
        <Card t={t}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>⭐ Favorites</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>{store.favorites.length} saved</Text>
          </View>
          <Text style={{ color: t.muted, fontSize: 13, marginBottom: 14 }}>Questions you thumbs-up'd during a quiz.</Text>

          {store.favorites.length === 0 ? (
            <Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 20 }}>No favorites yet. Tap 👍 during a quiz to save questions.</Text>
          ) : (
            store.favorites.map((q, i) => (
              <View key={q.id || i} style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Badge label={TYPE_LABELS[q.type] || q.type} t={t} />
                    <Text style={{ color: t.text, fontSize: 14, marginTop: 6, lineHeight: 20 }}>{q.prompt}</Text>
                    <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}><Text style={{ fontWeight: '600' }}>Answer: </Text>{q.answer}</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeFav(i)} style={{ padding: 4 }}>
                    <Text style={{ color: t.bad, fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          <View style={{ gap: 8, marginTop: 10 }}>
            {store.favorites.length > 0 && <Btn label="Quiz me on favorites" onPress={quizFavs} t={t} />}
            {store.favorites.length > 0 && <Btn label="Clear all favorites" onPress={clearFavs} variant="bad" t={t} />}
          </View>
        </Card>

        {/* History */}
        <Card t={t}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>📜 Session history</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>{store.history.length} sessions</Text>
          </View>

          {store.history.length === 0 ? (
            <Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 20 }}>No sessions yet. Complete a quiz to see history.</Text>
          ) : (
            store.history.map((rec) => {
              const pct = rec.total ? Math.round((rec.correct / rec.total) * 100) : 0;
              return (
                <View key={rec.id} style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 }}>
                  <Text style={{ color: t.text, fontWeight: '600', fontSize: 14 }}>{new Date(rec.date).toLocaleString()}</Text>
                  <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>
                    {rec.total} questions · {rec.correct} correct · {rec.incorrect} wrong · {rec.skipped} skipped · {pct}%
                  </Text>
                  {rec.questions.some((q) => !q.correct && q.rated !== -1) && (
                    <TouchableOpacity onPress={() => {
                      const missed = rec.questions.filter((q) => !q.correct && q.rated !== -1).map((q) => ({ ...q, id: `redo_${Math.random()}` })) as any;
                      startSession(missed);
                      router.push('/(tabs)/quiz');
                    }} style={{ marginTop: 8 }}>
                      <Text style={{ color: t.primary, fontSize: 13, fontWeight: '600' }}>Redo missed questions →</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}

          {store.history.length > 0 && (
            <Btn label="Clear history" onPress={clearHistory} variant="bad" style={{ marginTop: 10 }} t={t} />
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
