import Colors, { DarkColors } from '@/constants/colors';
import { useTheme } from '@/contexts/ThemeContext';

export function useColors() {
  const { isDark } = useTheme();
  return isDark ? DarkColors : Colors;
}

export type { ColorSet } from '@/constants/colors';
