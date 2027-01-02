import React, { createContext, useContext } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export const themes = {
  classic: {
    name: 'Premium Classic', paper: '#f7f2e8', surface: '#fffdf7', ink: '#231e19', muted: '#62574b',
    border: '#ded0b9', action: '#252019', actionText: '#fff6df', gold: '#e8c780',
    banner: '#1f1b17', bannerText: '#fff5e4', up: '#255a3d', down: '#95362d',
  },
  luxury: {
    name: 'Modern Luxury', paper: '#151918', surface: '#202723', ink: '#f4eee0', muted: '#bdc8bb',
    border: '#495950', action: '#dfbe7d', actionText: '#211c13', gold: '#d7b878',
    banner: '#162923', bannerText: '#f9f1df', up: '#91d5b4', down: '#ffafa6',
  },
  collector: {
    name: 'Modern Collector', paper: '#f3f8f5', surface: '#ffffff', ink: '#172a23', muted: '#4c635a',
    border: '#d0ded7', action: '#126044', actionText: '#ffffff', gold: '#126044',
    banner: '#e2f4e9', bannerText: '#17382b', up: '#176044', down: '#a23639',
  },
};

export const ThemeContext = createContext(themes.classic);
export const useTheme = () => useContext(ThemeContext);

const serif = Platform.select({ ios: 'Georgia', web: 'Georgia, serif', default: 'serif' });

const styles = StyleSheet.create({
  content: { alignSelf: 'center', width: '100%', maxWidth: 640, padding: 20, gap: 16 },
  button: { minHeight: 48, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  panel: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 10 },
  title: { fontSize: 30, fontWeight: '600' },
});

export function Page({ children }) {
  const theme = useTheme();
  return <ScrollView style={{ backgroundColor: theme.paper }} contentContainerStyle={styles.content}
    keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

export function Title({ children, color }) {
  const theme = useTheme();
  return <Text accessibilityRole="header" style={[styles.title, { color: color ?? theme.ink,
    fontFamily: theme.name === 'Modern Collector' ? undefined : serif }]}>{children}</Text>;
}

export function Copy({ children, color }) {
  const theme = useTheme();
  return <Text style={{ color: color ?? theme.muted, fontSize: 16, lineHeight: 23 }}>{children}</Text>;
}

export function Panel({ children, banner = false }) {
  const theme = useTheme();
  return <View style={[styles.panel, { backgroundColor: banner ? theme.banner : theme.surface, borderColor: theme.border }]}>{children}</View>;
}

export function Action({ children, onPress, secondary = false, disabled = false, selected }) {
  const theme = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.button, {
      backgroundColor: secondary ? theme.surface : theme.action,
      borderColor: secondary ? theme.border : theme.action,
      opacity: disabled ? 0.5 : pressed ? 0.78 : 1,
    }]}>
    <Text style={{ fontSize: 16, fontWeight: '600', color: secondary ? theme.ink : theme.actionText }}>{children}</Text>
  </Pressable>;
}
