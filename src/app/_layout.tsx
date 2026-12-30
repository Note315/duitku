// Duitku Tab Layout - Warm Editorial Finance with SQLite foundation

import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { useAppFont } from '@/constants/theme';
import { DatabaseProvider, DATABASE_NAME } from '@/core/database';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';

// Extend expo-router themes with Duitku Warm Editorial Finance tokens
const DuitkuLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#7A492E',
    onPrimary: '#1C1815',
    primaryTint: '#7A492E',
    tintColor: '#1C1815',
    tabBarBackgroundColor: '#EAE4D7',
    tabBarItemTintColor: '#1C1815',
    tabBarItemHoverColor: '#7A492E',
    statusbarColor: '#FAF9F6',
  },
};

const DuitkuDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#7A492E',
    onPrimary: '#F3EFE4',
    primaryTint: '#7A492E',
    tintColor: '#F3EFE4',
    tabBarBackgroundColor: '#1C1815',
    tabBarItemTintColor: '#F3EFE4',
    tabBarItemHoverColor: '#7A492E',
    statusbarColor: '#11100E',
  },
};

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const fontsLoaded = useAppFont();
  const theme = colorScheme === 'dark' ? DuitkuDarkTheme : DuitkuLightTheme;

  // Keep the native splash screen visible until custom fonts are ready.
  if (!fontsLoaded) {
    return null;
  }

  return (
    <DatabaseProvider databaseName={DATABASE_NAME}>
      <ThemeProvider value={theme}>
        <AnimatedSplashOverlay />
        <AppTabs />
      </ThemeProvider>
    </DatabaseProvider>
  );
}