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
  const borderRadius = Math.round(dim * 0.28);
  const fontSize = Math.round(dim * 0.52);

  const showDetails = dim >= 52;

  const mark = (
    <View style={{ width: dim, height: dim }}>
      {/* Deep rose outer glow — layered behind */}
      <View
        style={{
          position: 'absolute',
          inset: -3,
          borderRadius: borderRadius + 3,
          backgroundColor: 'rgba(184,92,110,0.22)',
        }}
      />

      {/* Main body — rich dark-to-rose diagonal gradient */}
      <LinearGradient
        colors={['#1A0A12', '#3B1525', '#9D3D58']}
        start={{ x: 0.05, y: 0.05 }}
        end={{ x: 0.95, y: 0.95 }}
        style={{
          width: dim,
          height: dim,
          borderRadius,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Glass highlight — top-left shimmer */}
        <LinearGradient
          colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: dim * 0.72,
            height: dim * 0.52,
            borderTopLeftRadius: borderRadius,
          }}
        />

        {/* N letterform */}
        <Text style={[styles.letter, { fontSize }]}>N</Text>

        {/* Bottom rose accent bar */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: borderRadius * 0.6,
            right: borderRadius * 0.6,
            height: Math.max(2, Math.round(dim * 0.06)),
            borderTopLeftRadius: 999,
            borderTopRightRadius: 999,
            backgroundColor: 'rgba(212,112,138,0.65)',
          }}
        />

        {/* Fine detail sparkle dots — md and above only */}
        {showDetails && (
          <>
            <View
              style={{
                position: 'absolute',
                top: dim * 0.17,
                right: dim * 0.16,
                width: Math.round(dim * 0.055),
                height: Math.round(dim * 0.055),
                borderRadius: 99,
                backgroundColor: 'rgba(255,255,255,0.55)',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: dim * 0.28,
                right: dim * 0.235,
                width: Math.round(dim * 0.035),
                height: Math.round(dim * 0.035),
                borderRadius: 99,
                backgroundColor: 'rgba(255,255,255,0.30)',
              }}
            />
          </>
        )}
      </LinearGradient>
    </View>
  );

  if (showRing) {
    const pad = 8;
    const ringDim = dim + pad * 2;
    return (
      <View
        style={[
          { width: ringDim, height: ringDim, alignItems: 'center', justifyContent: 'center' },
          style,
        ]}
      >
        {/* Outer decorative ring */}
        <View
          style={{
            position: 'absolute',
            width: ringDim,
            height: ringDim,
            borderRadius: Math.round((ringDim) * 0.32),
            borderWidth: 1,
            borderColor: 'rgba(184,92,110,0.38)',
          }}
        />
        {mark}
      </View>
    );
  }

  return <View style={style}>{mark}</View>;
}

const styles = StyleSheet.create({
  letter: {
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -1.5,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
});
