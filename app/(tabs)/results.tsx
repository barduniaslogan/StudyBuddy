import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../utils/StoreContext';
import { dark, light } from '../../utils/theme';
import { Card, Btn, Badge, StatBox } from '../../components/Ui';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ResultsScreen() {
  const { store } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const router = useRouter();
  const rec = store.history[0];

  const TYPE_LABELS: Record<string, string> = { mcq: 'MCQ', short: 'Short', fill: 'Fill', tf: 'T/F', calc: 'Calc' };

  if (!rec) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center', marginBottom: 20 }}>No results yet. Complete a quiz to see your results here.</Text>
        <Btn label="Start studying" onPress={() => router.replace('/(tabs)')} t={t} />
      </SafeAreaView>
    );
  }

  const pct = rec.total ? Math.round((rec.correct / rec.total) * 100) : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800', marginBottom: 4 }}>Session results</Text>
          <Text style={{ color: t.muted, fontSize: 13, marginBottom: 16 }}>{new Date(rec.date).toLocaleString()}</Text>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <StatBox num={rec.correct} label="Correct" t={t} />
            <StatBox num={rec.incorrect} label="Incorrect" t={t} />
            <StatBox num={rec.skipped} label="Skipped" t={t} />
            <StatBox num={`${pct}%`} label="Score" t={t} />
          </View>
          <View style={{ gap: 10, marginTop: 18 }}>
            <Btn label="Study again" onPress={() => router.replace('/(tabs)')} t={t} />
          </View>
        </Card>

        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '700', marginBottom: 12 }}>All questions</Text>
          {rec.questions.map((q, i) => {
            const mark = q.skipped ? '➖' : q.correct ? '✓' : '✗';
            const markColor = q.skipped ? t.muted : q.correct ? t.good : t.bad;
            return (
              <View key={i} style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Text style={{ color: markColor, fontWeight: '800', fontSize: 16 }}>{mark}</Text>
                  <Text style={{ color: t.muted, fontSize: 13 }}>Q{i + 1}</Text>
                  <Badge label={TYPE_LABELS[q.type] || q.type} t={t} />
                </View>
                <Text style={{ color: t.text, fontSize: 14, lineHeight: 20 }}>{q.prompt}</Text>
                <Text style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>
                  <Text style={{ fontWeight: '600' }}>Answer: </Text>{q.answer}
                  {q.user ? <Text><Text style={{ color: t.muted }}> · Your answer: </Text>{q.user}</Text> : null}
                </Text>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
