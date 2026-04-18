import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StaticColors from '@/constants/colors';
import { useColors } from '@/hooks/useColors';
const Colors = StaticColors;
import { useLanguage, tr } from '@/lib/i18n';

interface CrisisBannerProps {
  onDismiss: () => void;
}

export function CrisisBanner({ onDismiss }: CrisisBannerProps) {
  const Colors = useColors();
  const { language, t } = useLanguage();

  const handleCall = () => {
    if (Platform.OS !== 'web') {
      Linking.openURL('tel:988');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="alert-circle" size={20} color={Colors.error} />
          <Text style={styles.title}>{tr(t.crisis.title, language)}</Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={12}>
          <Ionicons name="close" size={20} color={Colors.textSecondary} />
        </Pressable>
      </View>
      <Text style={styles.body}>
        {tr(t.crisis.body, language)}
      </Text>
      {Platform.OS !== 'web' && (
        <Pressable
          onPress={handleCall}
          style={({ pressed }) => [
            styles.callBtn,
            pressed && { opacity: 0.9 },
          ]}
        >
          <Ionicons name="call" size={16} color={Colors.textInverse} />
          <Text style={styles.callText}>{tr(t.crisis.helpline, language)}</Text>
        </Pressable>
      )}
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
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.error,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 4,
  },
  callText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textInverse,
  },
});
