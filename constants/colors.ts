const Colors = {
  primary: '#D4915E',
  primaryLight: '#E0A878',
  primaryDark: '#B87A4A',
  primaryMuted: 'rgba(212, 145, 94, 0.12)',

  secondary: '#8BA888',
  secondaryLight: '#A3BDA0',
  secondaryDark: '#6E8D6B',

  accent: '#E8756D',
  accentLight: '#F09A94',
  accentMuted: 'rgba(232, 117, 109, 0.12)',

  navy: '#0F1A2E',
  navyLight: '#1A2740',
  navyMuted: '#243350',

  background: '#F5F0E8',
  surface: '#FEFCF8',
  surfaceElevated: '#F0EAE0',
  surfaceMuted: '#E8E2D8',

  text: '#1C1917',
  textSecondary: '#6B6560',
  textTertiary: '#9E9590',
  textInverse: '#FEFCF8',

  border: '#E0D8CC',
  borderLight: '#EBE5DC',

  success: '#6B9E6B',
  warning: '#D4915E',
  error: '#C95F5F',

  mood: {
    calm: '#8BA888',
    hopeful: '#A3BDA0',
    anxious: '#D4B85E',
    overwhelmed: '#D4915E',
    lonely: '#8BA0B8',
    sad: '#9B8FC7',
    angry: '#C95F5F',
  } as Record<string, string>,

  category: {
    anxiety: '#8BA0B8',
    workStress: '#D4915E',
    marriage: '#C9A5B8',
    loneliness: '#8BA0B8',
    family: '#8BA888',
    university: '#D4B85E',
    bullying: '#D49A7A',
    grief: '#9B8FC7',
  },

  light: {
    text: '#1C1917',
    background: '#F5F0E8',
    tint: '#D4915E',
    tabIconDefault: '#9E9590',
    tabIconSelected: '#D4915E',
  },
};

export default Colors;
