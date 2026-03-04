import { useColorScheme } from 'react-native';
import Colors from '@/constants/colors';

export function useTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? Colors.dark : Colors.light;

  return {
    ...theme,
    isDark,
    primary: Colors.primary,
    primaryDark: Colors.primaryDark,
    primaryLight: Colors.primaryLight,
    secondary: Colors.secondary,
    secondaryDark: Colors.secondaryDark,
    secondaryLight: Colors.secondaryLight,
    accent: Colors.accent,
    accentDark: Colors.accentDark,
    accentLight: Colors.accentLight,
    success: Colors.success,
    warning: Colors.warning,
    error: Colors.error,
  };
}
