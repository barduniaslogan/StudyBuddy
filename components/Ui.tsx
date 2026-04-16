import React from 'react';
import {
  View, Text, TouchableOpacity, TextInput, StyleSheet,
  ViewStyle, TextStyle, ActivityIndicator, ScrollView,
} from 'react-native';
import { Theme } from '../utils/theme';

// ── Card ──────────────────────────────────────────────────────────────────────
export function Card({ children, style, t }: { children: React.ReactNode; style?: ViewStyle; t: Theme }) {
  return (
    <View style={[{ backgroundColor: t.card, borderColor: t.border, borderWidth: 1, borderRadius: 14, padding: 18, marginBottom: 16 }, style]}>
      {children}
    </View>
  );
}

// ── Btn ───────────────────────────────────────────────────────────────────────
type BtnVariant = 'primary' | 'ghost' | 'good' | 'bad' | 'warn';
export function Btn({
  label, onPress, variant = 'primary', disabled, loading, small, style, t,
}: {
  label: string; onPress: () => void; variant?: BtnVariant; disabled?: boolean;
  loading?: boolean; small?: boolean; style?: ViewStyle; t: Theme;
}) {
  const bg = variant === 'primary' ? t.primary : variant === 'good' ? t.good : variant === 'bad' ? t.bad : variant === 'warn' ? t.warn : 'transparent';
  const border = variant === 'ghost' ? t.border : bg;
  const color = variant === 'ghost' ? t.text : '#fff';
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[{
        backgroundColor: bg, borderColor: border, borderWidth: 1,
        borderRadius: 10, paddingVertical: small ? 8 : 12, paddingHorizontal: small ? 12 : 16,
        alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6,
        opacity: disabled || loading ? 0.5 : 1,
      }, style]}
    >
      {loading && <ActivityIndicator size="small" color={color} />}
      <Text style={{ color, fontWeight: '600', fontSize: small ? 14 : 16 }}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
export function Badge({ label, t }: { label: string; t: Theme }) {
  return (
    <View style={{ backgroundColor: `${t.accent}22`, borderColor: `${t.accent}55`, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ color: t.accent, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Text>
    </View>
  );
}

// ── Input ─────────────────────────────────────────────────────────────────────
export function Input({ value, onChangeText, placeholder, multiline, secureTextEntry, style, t }: {
  value: string; onChangeText: (v: string) => void; placeholder?: string;
  multiline?: boolean; secureTextEntry?: boolean; style?: ViewStyle; t: Theme;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={t.muted}
      secureTextEntry={secureTextEntry}
      multiline={multiline}
      style={[{
        backgroundColor: t.card2, color: t.text, borderColor: t.border, borderWidth: 1,
        borderRadius: 10, padding: 12, fontSize: 16, fontFamily: 'System',
        minHeight: multiline ? 100 : undefined, textAlignVertical: multiline ? 'top' : undefined,
      }, style as TextStyle]}
    />
  );
}

// ── ProgressBar ───────────────────────────────────────────────────────────────
export function ProgressBar({ progress, t }: { progress: number; t: Theme }) {
  return (
    <View style={{ height: 6, backgroundColor: t.card2, borderRadius: 999, overflow: 'hidden', marginTop: 8 }}>
      <View style={{ height: '100%', width: `${Math.min(100, Math.max(0, progress * 100))}%`, backgroundColor: t.primary, borderRadius: 999 }} />
    </View>
  );
}

// ── Pill ──────────────────────────────────────────────────────────────────────
export function Pill({ label, t }: { label: string; t: Theme }) {
  return (
    <View style={{ backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

// ── SectionHeader ─────────────────────────────────────────────────────────────
export function SectionHeader({ title, right, t }: { title: string; right?: React.ReactNode; t: Theme }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
      {right}
    </View>
  );
}

// ── StatBox ───────────────────────────────────────────────────────────────────
export function StatBox({ num, label, t }: { num: string | number; label: string; t: Theme }) {
  return (
    <View style={{ flex: 1, minWidth: 80, backgroundColor: t.card2, borderColor: t.border, borderWidth: 1, borderRadius: 10, padding: 12, alignItems: 'center' }}>
      <Text style={{ color: t.accent, fontSize: 26, fontWeight: '800' }}>{num}</Text>
      <Text style={{ color: t.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

// ── WarnBanner ────────────────────────────────────────────────────────────────
export function WarnBanner({ message, t }: { message: string; t: Theme }) {
  return (
    <View style={{ backgroundColor: `${t.warn}18`, borderColor: t.warn, borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 10 }}>
      <Text style={{ color: t.warn, fontSize: 13 }}>{message}</Text>
    </View>
  );
}

export function GoodBanner({ message, t }: { message: string; t: Theme }) {
  return (
    <View style={{ backgroundColor: `${t.good}18`, borderColor: t.good, borderWidth: 1, borderRadius: 8, padding: 10, marginTop: 10 }}>
      <Text style={{ color: t.good, fontSize: 13 }}>{message}</Text>
    </View>
  );
}

// ── Chip ──────────────────────────────────────────────────────────────────────
export function Chip({ label, selected, onPress, t }: { label: string; selected: boolean; onPress: () => void; t: Theme }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: selected ? `${t.primary}33` : t.card2,
        borderColor: selected ? t.primary : t.border,
        borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
      }}
    >
      <Text style={{ color: selected ? t.primary : t.text, fontWeight: selected ? '600' : '400' }}>{label}</Text>
    </TouchableOpacity>
  );
}
