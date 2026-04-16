import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../utils/StoreContext';
import { useSession } from '../_session';
import { dark, light } from '../../utils/theme';
import { Btn, ProgressBar } from '../../components/Ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashCard } from '../../utils/types';

function flashKey(q: { prompt: string; answer: string }) { return q.prompt + '|||' + q.answer; }

export default function FlashScreen() {
  const { store, update } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const { session, questions } = useSession();
  const router = useRouter();

  const qs = session.questions.length ? session.questions : questions;
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => { setIndex(0); setRevealed(false); setDone(false); }, [session.questions]);

  function getCard(q: typeof qs[0]): FlashCard {
    const k = flashKey(q);
    return store.flash[k] || { ease: 2.5, interval: 0, due: 0, reps: 0 };
  }

  function rate(r: 1 | 2 | 3 | 4) {
    const q = qs[index];
    const k = flashKey(q);
    const c = getCard(q);
    if (r === 1) { c.reps = 0; c.interval = 1; }
    else {
      c.reps = (c.reps || 0) + 1;
      if (c.reps === 1) c.interval = 1;
      else if (c.reps === 2) c.interval = 6;
      else c.interval = Math.round((c.interval || 1) * (c.ease || 2.5));
    }
    c.ease = Math.max(1.3, (c.ease || 2.5) + (0.1 - (4 - r) * (0.08 + (4 - r) * 0.02)));
    c.due = Date.now() + c.interval * 24 * 60 * 60 * 1000;
    update({ flash: { ...store.flash, [k]: c } });
    if (index + 1 >= qs.length) setDone(true);
    else { setIndex(index + 1); setRevealed(false); }
  }

  if (!qs.length) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center', marginBottom: 20 }}>No flashcards. Generate questions on the Study tab first.</Text>
        <Btn label="Go to Study" onPress={() => router.replace('/(tabs)')} t={t} />
      </SafeAreaView>
    );
  }

  if (done) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>🎉</Text>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', marginBottom: 6 }}>Session complete!</Text>
        <Text style={{ color: t.muted, textAlign: 'center', marginBottom: 24 }}>{qs.length} card{qs.length !== 1 ? 's' : ''} reviewed.</Text>
        <Btn label="Review again" onPress={() => { setIndex(0); setRevealed(false); setDone(false); }} t={t} style={{ marginBottom: 10, width: '100%' }} />
        <Btn label="Back to Study" onPress={() => router.replace('/(tabs)')} variant="ghost" t={t} style={{ width: '100%' }} />
      </SafeAreaView>
    );
  }

  const q = qs[index];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg, padding: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Flashcard {index + 1}</Text>
        <Text style={{ color: t.muted }}>{index + 1} / {qs.length}</Text>
      </View>
      <ProgressBar progress={index / qs.length} t={t} />

      {/* Card face */}
      <TouchableOpacity onPress={() => setRevealed((v) => !v)}
        style={{ flex: 1, backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 20, padding: 28, alignItems: 'center', justifyContent: 'center', marginTop: 16, marginBottom: 16 }}>
        {!revealed ? (
          <View style={{ alignItems: 'center' }}>
            <View style={{ backgroundColor: `${t.accent}22`, borderColor: `${t.accent}55`, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 16 }}>
              <Text style={{ color: t.accent, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{q.type}</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '600', textAlign: 'center', lineHeight: 28 }}>{q.prompt}</Text>
            <Text style={{ color: t.muted, fontSize: 13, marginTop: 20 }}>Tap to reveal answer</Text>
          </View>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <View style={{ backgroundColor: `${t.good}22`, borderColor: `${t.good}55`, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 16 }}>
              <Text style={{ color: t.good, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>Answer</Text>
            </View>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>{q.answer}</Text>
            {q.context && (
              <View style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 12, marginTop: 16, alignSelf: 'stretch' }}>
                <Text style={{ color: t.muted, fontSize: 13 }}>{[q.context.before, q.context.target, q.context.after].filter(Boolean).join(' ')}</Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>

      {/* Rating buttons — only shown after reveal */}
      {revealed && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {[
            { r: 1 as const, label: 'Again', sub: '< 1 min', color: t.bad },
            { r: 2 as const, label: 'Hard', sub: '~ 6 min', color: t.warn },
            { r: 3 as const, label: 'Good', sub: '~ 10 min', color: t.primary },
            { r: 4 as const, label: 'Easy', sub: '~ 4 days', color: t.good },
          ].map(({ r, label, sub, color }) => (
            <TouchableOpacity key={r} onPress={() => rate(r)}
              style={{ flex: 1, backgroundColor: color, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{label}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 }}>{sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Btn label="End session" onPress={() => router.replace('/(tabs)')} variant="ghost" t={t} />
    </SafeAreaView>
  );
}
