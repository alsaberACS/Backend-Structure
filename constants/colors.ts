const Colors = {
  primary: '#2A7C6F',
  primaryLight: '#3A9B8C',
  primaryDark: '#1E5D54',
  primaryMuted: 'rgba(42, 124, 111, 0.12)',

  secondary: '#E8D5B7',
  secondaryLight: '#F5EDE0',
  secondaryDark: '#C4A882',

  accent: '#E07A5F',
  accentLight: '#F4A28C',
  accentMuted: 'rgba(224, 122, 95, 0.12)',

  background: '#FAFAF7',
  surface: '#FFFFFF',
  surfaceElevated: '#F5F3EE',
  surfaceMuted: '#F0EDE7',

  text: '#1A1A2E',
  textSecondary: '#6B6B80',
  textTertiary: '#9E9EB0',
  textInverse: '#FFFFFF',

  border: '#E8E6E1',
  borderLight: '#F0EDE7',

  success: '#4CAF7D',
  warning: '#F5A623',
  error: '#E05757',

  mood: {
    calm: '#4CAF7D',
    hopeful: '#7BC67E',
    anxious: '#F5C842',
    overwhelmed: '#F5A623',
    lonely: '#9BB8D3',
    sad: '#8B8FC7',
    angry: '#E05757',
  } as Record<string, string>,

  category: {
    anxiety: '#7BAFD4',
    workStress: '#E07A5F',
    marriage: '#D4A5C9',
    loneliness: '#9BB8D3',
    family: '#A8C686',
    university: '#F5C842',
    bullying: '#E09A7A',
    grief: '#8B8FC7',
  },

  light: {
    text: '#1A1A2E',
    background: '#FAFAF7',
    tint: '#2A7C6F',
    tabIconDefault: '#9E9EB0',
    tabIconSelected: '#2A7C6F',
  },
};

export default Colors;
