import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../utils/StoreContext';
import { useSession } from './_session';
import { dark, light } from '../utils/theme';
import { Card, Btn, Badge } from '../components/Ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Question } from '../utils/types';

export default function ReviewScreen() {
  const { store } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const { questions, setQuestions, startSession } = useSession();
  const router = useRouter();
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [editAnswer, setEditAnswer] = useState('');

  const TYPE_LABELS: Record<string, string> = { mcq: 'MCQ', short: 'Short', fill: 'Fill', tf: 'T/F', calc: 'Calc' };

  function openEdit(idx: number) {
    setEditingIdx(idx);
    setEditPrompt(questions[idx].prompt);
    setEditAnswer(questions[idx].answer);
  }

  function saveEdit() {
    if (editingIdx === null) return;
    const updated = questions.map((q, i) =>
      i === editingIdx ? { ...q, prompt: editPrompt.trim(), answer: editAnswer.trim() } : q
    );
    setQuestions(updated);
    setEditingIdx(null);
  }

  function deleteQ(idx: number) {
    Alert.alert('Delete question', 'Remove this question?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setQuestions(questions.filter((_, i) => i !== idx)) },
    ]);
  }

  function handleStartQuiz() {
    startSession(questions);
    router.replace('/(tabs)/quiz');
  }

  function handleStartFlash() {
    startSession(questions);
    router.replace('/(tabs)/flash');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>Review Questions</Text>
          <View style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text style={{ color: t.muted, fontSize: 12 }}>{questions.length} question{questions.length !== 1 ? 's' : ''}</Text>
          </View>
        </View>

        {questions.length === 0 && (
          <Text style={{ color: t.muted, textAlign: 'center', marginTop: 40 }}>No questions yet. Go back to generate some.</Text>
        )}

        {questions.map((q, idx) => (
          <View key={q.id} style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Badge label={TYPE_LABELS[q.type] || q.type} t={t} />
                  <Text style={{ color: t.muted, fontSize: 13 }}>#{idx + 1}</Text>
                </View>
                <Text style={{ color: t.text, fontSize: 14, lineHeight: 20 }}>{q.prompt}</Text>
                <Text style={{ color: t.muted, fontSize: 13, marginTop: 6 }}>
                  <Text style={{ fontWeight: '600' }}>Answer: </Text>{q.answer}
                </Text>
              </View>
              <View style={{ gap: 6 }}>
                <TouchableOpacity onPress={() => openEdit(idx)} style={{ backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                  <Text style={{ color: t.text, fontSize: 13 }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteQ(idx)} style={{ backgroundColor: `${t.bad}22`, borderColor: t.bad, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                  <Text style={{ color: t.bad, fontSize: 13 }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>

            {editingIdx === idx && (
              <View style={{ marginTop: 12, borderTopColor: t.border, borderTopWidth: 1, paddingTop: 12 }}>
                <Text style={{ color: t.muted, fontSize: 13, marginBottom: 4 }}>Prompt</Text>
                <TextInput value={editPrompt} onChangeText={setEditPrompt} multiline
                  style={{ backgroundColor: t.card, color: t.text, borderColor: t.border, borderWidth: 1, borderRadius: 8, padding: 8, fontSize: 14, textAlignVertical: 'top', minHeight: 60, marginBottom: 8 }} />
                <Text style={{ color: t.muted, fontSize: 13, marginBottom: 4 }}>Answer</Text>
                <TextInput value={editAnswer} onChangeText={setEditAnswer}
                  style={{ backgroundColor: t.card, color: t.text, borderColor: t.border, borderWidth: 1, borderRadius: 8, padding: 8, fontSize: 14, marginBottom: 8 }} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Btn label="Save" onPress={saveEdit} small t={t} style={{ flex: 1 }} />
                  <Btn label="Cancel" onPress={() => setEditingIdx(null)} small variant="ghost" t={t} style={{ flex: 1 }} />
                </View>
              </View>
            )}
          </View>
        ))}

        <View style={{ gap: 10, marginTop: 8 }}>
          <Btn label="Start quiz →" onPress={handleStartQuiz} disabled={!questions.length} t={t} />
          <Btn label="Study as flashcards" onPress={handleStartFlash} variant="ghost" disabled={!questions.length} t={t} />
          <Btn label="Back to setup" onPress={() => router.back()} variant="ghost" t={t} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
