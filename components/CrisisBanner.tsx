import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
import { useLanguage, tr } from '@/lib/i18n';

const Colors = StaticColors;

interface CrisisBannerProps {
  onDismiss: () => void;
}

export function CrisisBanner({ onDismiss }: CrisisBannerProps) {
  const Colors = useColors();
  const { language, t } = useLanguage();

  return (
    <View style={[styles.container, { backgroundColor: Colors.error + '0D', borderColor: Colors.error + '25' }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="alert-circle" size={20} color={Colors.error} />
          <Text style={[styles.title, { color: Colors.error }]}>{tr(t.crisis.title, language)}</Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={12}>
          <Ionicons name="close" size={20} color={Colors.textSecondary} />
        </Pressable>
      </View>
      <Text style={[styles.body, { color: Colors.text }]}>
        {tr(t.crisis.body, language)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.error + '0D',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.error + '25',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.error,
  },
  body: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    lineHeight: 19,
  },
});
