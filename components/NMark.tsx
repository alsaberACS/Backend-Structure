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
  const borderRadius = Math.round(dim * 0.24); // iOS rounded-square shape

  // N letterform
  const fontSize = Math.round(dim * 0.46);

  // Nest arc — only visible at sm and above
  const showArc = dim >= 38;
  const arcWidth = dim * 0.62;
  const arcHeight = dim * 0.24;
  const arcBorder = Math.max(2, Math.round(dim * 0.066));
  const arcBottom = dim * 0.13;

  // Vertical centre of N: shift up by ~10% so the arc fits below
  const letterMarginTop = showArc ? Math.round(dim * 0.04) : 0;
  const letterMarginBottom = showArc ? Math.round(dim * 0.12) : 0;

  const mark = (
    <LinearGradient
      colors={['#D4708A', '#B85C6E', '#8A3A4E']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        styles.square,
        { width: dim, height: dim, borderRadius },
      ]}
    >
      {/* N letterform — nudged upward to leave room for nest arc */}
      <Text
        style={[
          styles.letter,
          {
            fontSize,
            marginTop: letterMarginTop,
            marginBottom: letterMarginBottom,
          },
        ]}
      >
        N
      </Text>

      {/* Nest arc — the curved bowl beneath the N, matching the app icon */}
      {showArc && (
        <View
          style={{
            position: 'absolute',
            bottom: arcBottom,
            width: arcWidth,
            height: arcHeight,
            borderBottomLeftRadius: arcWidth * 0.55,
            borderBottomRightRadius: arcWidth * 0.55,
            borderWidth: arcBorder,
            borderColor: 'rgba(255,255,255,0.93)',
            borderTopWidth: 0,
          }}
        />
      )}
    </LinearGradient>
  );

  if (showRing) {
    const ringDim = dim + 10;
    return (
      <View
        style={[
          { width: ringDim, height: ringDim, alignItems: 'center', justifyContent: 'center' },
          style,
        ]}
      >
        <View
          style={{
            position: 'absolute',
            width: ringDim,
            height: ringDim,
            borderRadius: Math.round(ringDim * 0.28),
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
  square: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  letter: {
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
});
