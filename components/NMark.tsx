import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type NMarkSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<NMarkSize, number> = {
  xs: 30,
  sm: 38,
  md: 52,
  lg: 80,
  xl: 104,
};

interface NMarkProps {
  size?: NMarkSize;
  style?: object;
  showRing?: boolean;
}

export function NMark({ size = 'md', style, showRing = false }: NMarkProps) {
  const dim = SIZE_MAP[size];
  const fontSize = Math.round(dim * 0.46);
  const borderRadius = dim / 2;

  const mark = (
    <LinearGradient
      colors={['#D4708A', '#B85C6E', '#8A3A4E']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.circle, { width: dim, height: dim, borderRadius }]}
    >
      <Text style={[styles.letter, { fontSize, lineHeight: dim }]}>N</Text>
    </LinearGradient>
  );

  if (showRing) {
    return (
      <View style={[{ width: dim + 10, height: dim + 10, alignItems: 'center', justifyContent: 'center' }, style]}>
        <View
          style={{
            position: 'absolute',
            width: dim + 10,
            height: dim + 10,
            borderRadius: (dim + 10) / 2,
            borderWidth: 1.5,
            borderColor: 'rgba(184,92,110,0.35)',
          }}
        />
        {mark}
      </View>
    );
  }

  return <View style={style}>{mark}</View>;
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
