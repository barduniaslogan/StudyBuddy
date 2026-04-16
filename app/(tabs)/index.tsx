import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Alert,
  TextInput, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useStore } from '../../utils/StoreContext';
import { dark, light } from '../../utils/theme';
import { Card, Btn, Chip, WarnBanner, GoodBanner, SectionHeader, Pill } from '../../components/Ui';
import { generateQuestions, splitSections, isPreambleBlock } from '../../utils/questions';
import { generateQuestionsAI } from '../../utils/openai';
import { Source, QuestionType } from '../../utils/types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../_session';

const ALL_MODES: { key: QuestionType; label: string }[] = [
  { key: 'mcq', label: 'Multiple choice' },
  { key: 'short', label: 'Short answer' },
  { key: 'fill', label: 'Fill in the blank' },
  { key: 'tf', label: 'True / False' },
  { key: 'calc', label: 'Calculation' },
];

export default function HomeScreen() {
  const { store, update } = useStore();
  const t = store.theme === 'light' ? light : dark;
  const router = useRouter();
  const { setQuestions } = useSession();

  const [selectedModes, setSelectedModes] = useState<QuestionType[]>(['mcq', 'short']);
  const [numQ, setNumQ] = useState('10');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [genStatus, setGenStatus] = useState('');
  const [generating, setGenerating] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [showPaste, setShowPaste] = useState(false);

  function toggleMode(key: QuestionType) {
    setSelectedModes((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
  }

  function gatherText(): { text: string; skippedPreamble: boolean } {
    const srcs = store.sources.filter((s) => store.selectedSourceIds.includes(s.id));
    const pieces: string[] = [];
    let skippedPreamble = false;
    srcs.forEach((src) => {
      const secs = splitSections(src.text);
      const chosenIdxs = store.selectedSectionIds[src.id];
      const chosen = chosenIdxs?.length ? chosenIdxs.map((i) => secs[i]).filter(Boolean) : secs;
      chosen.forEach((sec) => {
        if (isPreambleBlock(sec)) { skippedPreamble = true; return; }
        pieces.push(sec);
      });
    });
    return { text: pieces.join('\n\n'), skippedPreamble };
  }

  async function handlePickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      setGenStatus(`Reading ${file.name}…`);
      let text = '';
      if (file.name.endsWith('.txt') || file.mimeType === 'text/plain') {
        text = await FileSystem.readAsStringAsync(file.uri);
      } else {
        Alert.alert('PDF/DOCX support', 'For best results, paste your text directly or use a .txt file. PDF/DOCX parsing is limited on mobile.');
        text = await FileSystem.readAsStringAsync(file.uri).catch(() => '');
      }
      text = text.trim();
      if (!text) { setGenStatus(`⚠ ${file.name} seemed empty.`); return; }
      addSource({ name: file.name, text });
      setGenStatus(`✓ Added ${file.name} (${text.length.toLocaleString()} chars)`);
    } catch (e: any) {
      setGenStatus(`⚠ Couldn't read file: ${e.message}`);
    }
  }

  function addSource({ name, text }: { name: string; text: string }) {
    const id = `src_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newSrc: Source = { id, name, text, added: Date.now() };
    const newSources = [...store.sources, newSrc];
    const newSelected = [...new Set([...store.selectedSourceIds, id])];
    update({ sources: newSources, selectedSourceIds: newSelected });
  }

  function removeSource(id: string) {
    Alert.alert('Remove source', 'Remove this source?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: () => {
          const newSources = store.sources.filter((s) => s.id !== id);
          const newSelected = store.selectedSourceIds.filter((i) => i !== id);
          const newSections = { ...store.selectedSectionIds };
          delete newSections[id];
          update({ sources: newSources, selectedSourceIds: newSelected, selectedSectionIds: newSections });
        },
      },
    ]);
  }

  function toggleSource(id: string) {
    const newSelected = store.selectedSourceIds.includes(id)
      ? store.selectedSourceIds.filter((i) => i !== id)
      : [...store.selectedSourceIds, id];
    update({ selectedSourceIds: newSelected });
  }

  function handleAddPaste() {
    if (!pasteText.trim()) { setGenStatus('⚠ Paste some text first.'); return; }
    addSource({ name: pasteTitle.trim() || 'Pasted notes', text: pasteText.trim() });
    setPasteTitle('');
    setPasteText('');
    setShowPaste(false);
    setGenStatus('✓ Added pasted text.');
  }

  async function handleGenerate() {
    if (!selectedModes.length) { setGenStatus('⚠ Pick at least one question type.'); return; }
    const { text, skippedPreamble } = gatherText();
    const count = Math.max(1, Math.min(200, parseInt(numQ) || 10));
    if (!text.trim() && !selectedModes.includes('calc')) {
      setGenStatus('⚠ Add and select study material first.');
      return;
    }
    setGenerating(true);
    setGenStatus(
      skippedPreamble
        ? (store.apiKey ? '🤖 Generating with AI… (skipped exam format sections)' : 'Generating… (skipped exam format sections)')
        : (store.apiKey ? '🤖 Generating with AI…' : 'Generating questions…')
    );
    try {
      let qs;
      if (store.apiKey) {
        qs = await generateQuestionsAI(text, selectedModes, count, difficulty, store.apiKey, store.aiModel);
      } else {
        qs = generateQuestions(text, selectedModes, count, difficulty);
      }
      if (!qs.length) { setGenStatus('⚠ Couldn\'t generate questions. Try more text or different modes.'); return; }
      setQuestions(qs);
      setGenStatus('');
      router.push('/review');
    } catch (e: any) {
      setGenStatus(`⚠ ${e.message}`);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <View>
            <Text style={{ color: t.primary, fontSize: 26, fontWeight: '800', letterSpacing: 0.3 }}>StudyBuddy</Text>
            <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>Upload notes and start studying</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => update({ theme: store.theme === 'dark' ? 'light' : 'dark' })}
              style={{ backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 8 }}>
              <Text style={{ fontSize: 18 }}>{store.theme === 'dark' ? '☀️' : '🌙'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/settings')}
              style={{ backgroundColor: store.apiKey ? `${t.good}22` : t.card, borderColor: store.apiKey ? t.good : t.border, borderWidth: 1, borderRadius: 10, padding: 8 }}>
              <Text style={{ fontSize: 18 }}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Step 1 */}
        <Card t={t}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>1. Study material</Text>
            <Pill label={`${store.sources.length} source${store.sources.length !== 1 ? 's' : ''}`} t={t} />
          </View>
          <Text style={{ color: t.muted, fontSize: 13, marginBottom: 14 }}>
            Add your notes as text files or paste them directly.
          </Text>

          <Btn label="📄  Pick a text file" onPress={handlePickFile} variant="ghost" t={t} style={{ marginBottom: 8 }} />
          <Btn label={showPaste ? 'Cancel paste' : '📋  Paste text'} onPress={() => setShowPaste((v) => !v)} variant="ghost" t={t} />

          {showPaste && (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: t.muted, fontSize: 13, marginBottom: 4 }}>Title (optional)</Text>
              <TextInput value={pasteTitle} onChangeText={setPasteTitle} placeholder="e.g. Biology Chapter 3" placeholderTextColor={t.muted}
                style={{ backgroundColor: t.card2, color: t.text, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 8, fontSize: 15 }} />
              <Text style={{ color: t.muted, fontSize: 13, marginBottom: 4 }}>Text</Text>
              <TextInput value={pasteText} onChangeText={setPasteText} placeholder="Paste your notes here…" placeholderTextColor={t.muted}
                multiline style={{ backgroundColor: t.card2, color: t.text, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 10, minHeight: 100, textAlignVertical: 'top', fontSize: 15, marginBottom: 8 }} />
              <Btn label="Add to library" onPress={handleAddPaste} small t={t} />
            </View>
          )}

          {store.sources.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600', marginBottom: 8 }}>YOUR LIBRARY</Text>
              {store.sources.map((src) => (
                <View key={src.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 8 }}>
                  <TouchableOpacity onPress={() => toggleSource(src.id)} style={{ marginRight: 10 }}>
                    <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: store.selectedSourceIds.includes(src.id) ? t.primary : t.border, backgroundColor: store.selectedSourceIds.includes(src.id) ? t.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                      {store.selectedSourceIds.includes(src.id) && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{src.name}</Text>
                    <Text style={{ color: t.muted, fontSize: 12 }}>{src.text.length.toLocaleString()} chars · {new Date(src.added).toLocaleDateString()}</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeSource(src.id)} style={{ padding: 4 }}>
                    <Text style={{ color: t.bad, fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Step 2 */}
        <Card t={t}>
          <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', marginBottom: 10 }}>2. Question types</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ALL_MODES.map((m) => (
              <Chip key={m.key} label={m.label} selected={selectedModes.includes(m.key)} onPress={() => toggleMode(m.key)} t={t} />
            ))}
          </View>

          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600', marginTop: 16, marginBottom: 8 }}>NUMBER OF QUESTIONS</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['5', '10', '20', '30'].map((n) => (
              <TouchableOpacity key={n} onPress={() => setNumQ(n)}
                style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: numQ === n ? t.primary : t.card2, borderWidth: 1, borderColor: numQ === n ? t.primary : t.border, alignItems: 'center' }}>
                <Text style={{ color: numQ === n ? '#fff' : t.text, fontWeight: '600' }}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600', marginTop: 14, marginBottom: 8 }}>DIFFICULTY</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['easy', 'medium', 'hard'] as const).map((d) => (
              <TouchableOpacity key={d} onPress={() => setDifficulty(d)}
                style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: difficulty === d ? t.primary : t.card2, borderWidth: 1, borderColor: difficulty === d ? t.primary : t.border, alignItems: 'center' }}>
                <Text style={{ color: difficulty === d ? '#fff' : t.text, fontWeight: '600', textTransform: 'capitalize' }}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {store.apiKey && (
            <GoodBanner message="🤖 AI mode active — questions will be generated using OpenAI." t={t} />
          )}

          {!!genStatus && (
            <Text style={{ color: genStatus.startsWith('⚠') ? t.bad : t.good, fontSize: 14, marginTop: 10 }}>{genStatus}</Text>
          )}

          <Btn label="Generate questions →" onPress={handleGenerate} loading={generating} disabled={generating} style={{ marginTop: 16 }} t={t} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
