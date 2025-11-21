import { useColorScheme } from 'react-native';
import { useAppSelector } from '@/store/hooks';
import { selectColorScheme } from '@/store/slices/uiSlice';

export function useEffectiveColorScheme() {
  const systemColorScheme = useColorScheme();
  const userColorScheme = useAppSelector(selectColorScheme);

  const effectiveColorScheme = userColorScheme === 'system'
    ? systemColorScheme
    : userColorScheme;

  return {
    colorScheme: effectiveColorScheme ?? 'light',
    isDark: effectiveColorScheme === 'dark',
    userPreference: userColorScheme,
  };
}
