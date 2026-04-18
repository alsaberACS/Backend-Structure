const Colors = {
  primary: '#B85C6E',
  primaryLight: '#D4849A',
  primaryDark: '#8A3A4E',
  primaryMuted: 'rgba(184, 92, 110, 0.10)',

  hero: '#15080E',
  heroMid: '#2A0E1C',
  heroBorder: 'rgba(184,92,110,0.22)',

  secondary: '#6B9467',
  secondaryLight: '#8AB587',
  secondaryDark: '#4E7349',

  accent: '#D4784A',
  accentLight: '#E89A72',
  accentMuted: 'rgba(212, 120, 74, 0.10)',

  warm: '#B85C6E',
  warmLight: '#D4849A',
  warmDark: '#8A3A4E',
  warmGradientStart: '#C97080',
  warmGradientMid: '#B85C6E',
  warmGradientEnd: '#A04560',

  sky: '#6B90A8',
  skyLight: '#8AAFC4',

  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceElevated: '#FDF6F7',
  surfaceMuted: '#F5EDEF',

  text: '#1C1515',
  textSecondary: '#5C4C4C',
  textTertiary: '#9E8686',
  textInverse: '#FFFFFF',

  border: '#EEDFDF',
  borderLight: '#F5EDED',

  success: '#5A9458',
  warning: '#D4784A',
  error: '#C0404A',

  mood: {
    calm: '#6B9467',
    hopeful: '#8AB587',
    anxious: '#C8A84E',
    overwhelmed: '#C87A4E',
    lonely: '#7A90B0',
    sad: '#8878B8',
    angry: '#C04040',
  } as Record<string, string>,

  category: {
    anxiety: '#7A90B0',
    workStress: '#C87A4E',
    marriage: '#B890A8',
    loneliness: '#7A90B0',
    family: '#6B9467',
    university: '#C8A84E',
    bullying: '#C89070',
    grief: '#8878B8',
  },

  light: {
    text: '#1A1010',
    background: '#FFFFFF',
    tint: '#B85C6E',
    tabIconDefault: '#A89090',
    tabIconSelected: '#B85C6E',
  },
};

export const DarkColors = {
  primary: '#C96E80',
  primaryLight: '#E090A4',
  primaryDark: '#9A4A5C',
  primaryMuted: 'rgba(201, 110, 128, 0.14)',

  hero: '#080306',
  heroMid: '#140A10',
  heroBorder: 'rgba(201,110,128,0.25)',

  secondary: '#7BA877',
  secondaryLight: '#9AC896',
  secondaryDark: '#5C8458',

  accent: '#E08A5C',
  accentLight: '#F0A880',
  accentMuted: 'rgba(224, 138, 92, 0.14)',

  warm: '#C96E80',
  warmLight: '#E090A4',
  warmDark: '#9A4A5C',
  warmGradientStart: '#C96E80',
  warmGradientMid: '#B85C6E',
  warmGradientEnd: '#A04560',

  sky: '#7AAABF',
  skyLight: '#96C0D8',

  background: '#0D0508',
  surface: '#1A0D11',
  surfaceElevated: '#221318',
  surfaceMuted: '#2A1A1F',

  text: '#F0E4E8',
  textSecondary: '#C4A0A8',
  textTertiary: '#7A5A62',
  textInverse: '#0D0508',

  border: '#3A1E28',
  borderLight: '#2A141C',

  success: '#6AAE68',
  warning: '#E08A5C',
  error: '#E05060',

  mood: {
    calm: '#7BA877',
    hopeful: '#9AC896',
    anxious: '#D8B85C',
    overwhelmed: '#D88A5C',
    lonely: '#8AAAC0',
    sad: '#9A8ACC',
    angry: '#E06060',
  } as Record<string, string>,

  category: {
    anxiety: '#8AAAC0',
    workStress: '#D88A5C',
    marriage: '#C8A0B8',
    loneliness: '#8AAAC0',
    family: '#7BA877',
    university: '#D8B85C',
    bullying: '#D8A07A',
    grief: '#9A8ACC',
  },

  light: {
    text: '#F0E4E8',
    background: '#0D0508',
    tint: '#C96E80',
    tabIconDefault: '#7A5A62',
    tabIconSelected: '#C96E80',
  },
};

export type ColorSet = typeof Colors;

export default Colors;
