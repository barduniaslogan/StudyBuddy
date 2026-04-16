import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../utils/StoreContext';
import { useSession } from '../_session';
import { dark, light } from '../../utils/theme';
import { Card, Btn, Badge, ProgressBar, StatBox } from '../../components/Ui';
import { checkCorrect } from '../../utils/questions';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Question } from '../../utils/types';

export default function QuizScreen() {
  const { store, update } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const { session, startSession, recordAnswer, recordRating, questions } = useSession();
  const router = useRouter();

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [localAnswers, setLocalAnswers] = useState<Array<{ user: string; correct: boolean; skipped: boolean; rated: number } | null>>([]);
  const [showResults, setShowResults] = useState(false);
  const [stats, setStats] = useState({ correct: 0, incorrect: 0, skipped: 0 });

  const qs = session.questions.length ? session.questions : questions;

  useEffect(() => {
    if (qs.length) {
      setIndex(0);
      setAnswered(false);
      setSelectedOption(null);
      setTextAnswer('');
      setFeedback(null);
      setLocalAnswers(qs.map(() => null));
      setShowResults(false);
      setStats({ correct: 0, incorrect: 0, skipped: 0 });
    }
  }, [session.questions]);

  if (!qs.length) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center', marginBottom: 20 }}>No quiz in progress. Go to Study to generate questions first.</Text>
        <Btn label="Go to Study" onPress={() => router.replace('/(tabs)')} t={t} />
      </SafeAreaView>
    );
  }

  const q = qs[index];
  const TYPE_LABELS: Record<string, string> = { mcq: 'Multiple choice', short: 'Short answer', fill: 'Fill in the blank', tf: 'True/False', calc: 'Calculation' };

  function handleSubmit() {
    if (answered) return;
    const userAns = (q.type === 'mcq' || q.type === 'tf') ? (selectedOption || '') : textAnswer.trim();
    if (!userAns) { Alert.alert('Select or type an answer first.'); return; }
    const correct = checkCorrect(q, userAns);
    const newAnswers = [...localAnswers];
    newAnswers[index] = { user: userAns, correct, skipped: false, rated: 0 };
    setLocalAnswers(newAnswers);
    setFeedback({ correct, message: correct ? '✓ Correct!' : `✗ Correct answer: ${q.answer}` });
    setAnswered(true);
    setStats((s) => ({ ...s, correct: s.correct + (correct ? 1 : 0), incorrect: s.incorrect + (correct ? 0 : 1) }));
  }

  function handleSkip() {
    if (answered) return;
    const newAnswers = [...localAnswers];
    newAnswers[index] = { user: '', correct: false, skipped: true, rated: 0 };
    setLocalAnswers(newAnswers);
    setFeedback({ correct: false, message: `Skipped. Answer: ${q.answer}` });
    setAnswered(true);
    setStats((s) => ({ ...s, skipped: s.skipped + 1 }));
  }

  function handleNext() {
    if (index + 1 >= qs.length) {
      finishQuiz();
    } else {
      setIndex(index + 1);
      setAnswered(false);
      setSelectedOption(null);
      setTextAnswer('');
      setFeedback(null);
    }
  }

  function finishQuiz() {
    const rec = {
      id: `h_${Date.now()}`,
      date: Date.now(),
      modes: [...new Set(qs.map((q) => q.type))] as any,
      total: qs.length,
      correct: stats.correct,
      incorrect: stats.incorrect,
      skipped: stats.skipped,
      questions: qs.map((q, i) => ({
        prompt: q.prompt, answer: q.answer, type: q.type,
        user: localAnswers[i]?.user || '',
        correct: !!localAnswers[i]?.correct,
        skipped: !!localAnswers[i]?.skipped,
        rated: localAnswers[i]?.rated || 0,
      })),
    };
    const history = [rec, ...store.history].slice(0, 50);
    update({ history });
    setShowResults(true);
  }

  function rateQuestion(dir: 1 | -1) {
    if (!answered) return;
    // Tapping the same button again deselects it
    const current = localAnswers[index]?.rated || 0;
    const newDir = current === dir ? 0 : dir;
    const newAnswers = [...localAnswers];
    if (newAnswers[index]) newAnswers[index] = { ...newAnswers[index]!, rated: newDir };
    setLocalAnswers(newAnswers);
    if (newDir === 1) {
      if (!store.favorites.some((x) => x.prompt === q.prompt)) {
        update({ favorites: [...store.favorites, { ...q }] });
      }
    } else {
      // Remove from favorites if deselected or marked bad
      update({ favorites: store.favorites.filter((x) => x.prompt !== q.prompt) });
    }
  }

  if (showResults) {
    const total = stats.correct + stats.incorrect + stats.skipped;
    const pct = total ? Math.round((stats.correct / total) * 100) : 0;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 6 }}>Session complete!</Text>
          <Text style={{ color: t.muted, textAlign: 'center', marginBottom: 20 }}>{pct}% accuracy</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
            <StatBox num={stats.correct} label="Correct" t={t} />
            <StatBox num={stats.incorrect} label="Incorrect" t={t} />
            <StatBox num={stats.skipped} label="Skipped" t={t} />
            <StatBox num={`${pct}%`} label="Score" t={t} />
          </View>
          <View style={{ gap: 10 }}>
            <Btn label="Study again" onPress={() => { setIndex(0); setAnswered(false); setSelectedOption(null); setTextAnswer(''); setFeedback(null); setLocalAnswers(qs.map(() => null)); setShowResults(false); setStats({ correct: 0, incorrect: 0, skipped: 0 }); }} t={t} />
            <Btn label="View results" onPress={() => router.replace('/(tabs)/results')} variant="ghost" t={t} />
            <Btn label="Back to Study" onPress={() => router.replace('/(tabs)')} variant="ghost" t={t} />
          </View>
          {/* Missed review */}
          {localAnswers.some((a) => a && !a.correct && a.rated !== -1) && (
            <Btn label="Review missed questions" onPress={() => {
              const missed = qs.filter((_, i) => localAnswers[i] && !localAnswers[i]!.correct && localAnswers[i]!.rated !== -1);
              startSession(missed);
              setIndex(0); setAnswered(false); setSelectedOption(null); setTextAnswer(''); setFeedback(null);
              setLocalAnswers(missed.map(() => null)); setShowResults(false); setStats({ correct: 0, incorrect: 0, skipped: 0 });
            }} variant="warn" style={{ marginTop: 10 }} t={t} />
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Question {index + 1}</Text>
          <Text style={{ color: t.muted, fontSize: 14 }}>{index + 1} / {qs.length}</Text>
        </View>
        <ProgressBar progress={index / qs.length} t={t} />

        <Card t={t} style={{ marginTop: 16 }}>
          {/* Source context — shown before the question for locally-generated questions */}
          {q.context && (q.context.before || q.context.target || q.context.after) && (
            <View style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 12, marginBottom: 14, backgroundColor: `${t.accent}0f`, borderRadius: 6, padding: 10 }}>
              <Text style={{ color: t.accent, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>📄 From your notes</Text>
              <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
                {[q.context.before, q.context.target, q.context.after].filter(Boolean).join(' ')}
              </Text>
            </View>
          )}
          <Badge label={TYPE_LABELS[q.type] || q.type} t={t} />
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '600', lineHeight: 26, marginTop: 10 }}>{q.prompt}</Text>

          {/* Options for MCQ / TF */}
          {(q.type === 'mcq' || q.type === 'tf') && q.options && (
            <View style={{ marginTop: 16, gap: 8 }}>
              {q.options.map((opt, i) => {
                let bgColor = t.card2;
                let borderColor = t.border;
                if (answered) {
                  if (opt === q.answer) { bgColor = `${t.good}22`; borderColor = t.good; }
                  else if (opt === selectedOption && opt !== q.answer) { bgColor = `${t.bad}22`; borderColor = t.bad; }
                } else if (opt === selectedOption) {
                  bgColor = `${t.primary}22`; borderColor = t.primary;
                }
                return (
                  <TouchableOpacity key={opt} onPress={() => { if (!answered) setSelectedOption(opt); }}
                    style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: bgColor, borderColor, borderWidth: 1, borderRadius: 10, padding: 12, gap: 10 }}>
                    <View style={{ width: 24, height: 24, borderRadius: 6, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: t.muted, fontWeight: '700', fontSize: 12 }}>{i + 1}</Text>
                    </View>
                    <Text style={{ color: t.text, flex: 1, fontSize: 15 }}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Text input for short/fill/calc */}
          {(q.type === 'short' || q.type === 'fill' || q.type === 'calc') && (
            <TextInput
              value={textAnswer}
              onChangeText={setTextAnswer}
              placeholder={q.type === 'calc' ? 'Enter numeric answer…' : 'Type your answer…'}
              placeholderTextColor={t.muted}
              editable={!answered}
              onSubmitEditing={handleSubmit}
              style={{ backgroundColor: t.card2, color: t.text, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginTop: 16 }}
            />
          )}
        </Card>

        {/* Feedback */}
        {feedback && (
          <View style={{ backgroundColor: feedback.correct ? `${t.good}18` : `${t.bad}18`, borderColor: feedback.correct ? t.good : t.bad, borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <Text style={{ color: feedback.correct ? t.good : t.bad, fontWeight: '700', fontSize: 16, marginBottom: 4 }}>{feedback.correct ? '✓ Correct!' : '✗ Not quite.'}</Text>
            {!feedback.correct && <Text style={{ color: t.text, fontSize: 14 }}>{feedback.message}</Text>}
            {q.context && (
              <View style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 10, marginTop: 10 }}>
                <Text style={{ color: t.muted, fontSize: 13 }}><Text style={{ fontWeight: '600' }}>From your notes: </Text>
                  {[q.context.before, q.context.target, q.context.after].filter(Boolean).join(' ')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Action buttons */}
        {!answered ? (
          <View style={{ gap: 10 }}>
            <Btn label="Submit answer" onPress={handleSubmit} t={t} />
            <Btn label="Skip" onPress={handleSkip} variant="ghost" t={t} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Btn label={index + 1 >= qs.length ? 'See results →' : 'Next question →'} onPress={handleNext} t={t} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity onPress={() => rateQuestion(1)}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
                  backgroundColor: localAnswers[index]?.rated === 1 ? `${t.good}22` : t.card2,
                  borderColor: localAnswers[index]?.rated === 1 ? t.good : t.border,
                  alignItems: 'center' }}>
                <Text style={{ color: localAnswers[index]?.rated === 1 ? t.good : t.text, fontWeight: '600', fontSize: 14 }}>👍 Save</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => rateQuestion(-1)}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
                  backgroundColor: localAnswers[index]?.rated === -1 ? `${t.bad}22` : t.card2,
                  borderColor: localAnswers[index]?.rated === -1 ? t.bad : t.border,
                  alignItems: 'center' }}>
                <Text style={{ color: localAnswers[index]?.rated === -1 ? t.bad : t.text, fontWeight: '600', fontSize: 14 }}>👎 Bad</Text>
              </TouchableOpacity>
            </View>
            <Btn label="End session" onPress={finishQuiz} variant="ghost" t={t} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
