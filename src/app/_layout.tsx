import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Loader } from '@/components/loader';
import { type Colors } from '@/components/theme';
import { Button, Empty } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { AppearanceProvider, useStyles, useTheme } from '@/components/appearance';

export default function RootLayout() {
  return (
    <AppearanceProvider>
      <App />
    </AppearanceProvider>
  );
}

function App() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const { dark, colors } = useTheme();
  // Used by the navigators for anything a screen doesn't paint itself.
  const base = dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.card, text: colors.text },
  };

  // The window behind the app, seen during transitions.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [colors.bg]);

  // If a font fails to load, carry on with the system font.
  if (!loaded && !error) return <Loader />;

  return (
    <StoreProvider>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ThemeProvider value={navigationTheme}>
        <Screens />
      </ThemeProvider>
    </StoreProvider>
  );
}

function Screens() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { status, problem, retry, signOut } = useStore();

  if (status === 'loading') {
    return <Loader />;
  }
  if (status === 'offline') {
    return (
      <View style={styles.center}>
        <Empty>{problem}</Empty>
        <Button label="Try again" onPress={retry} />
        <Button label="Sign out" variant="outline" onPress={signOut} />
      </View>
    );
  }

  const signedIn = status === 'ready';
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="group/[id]" />
        <Stack.Screen name="settle/[id]" />
        <Stack.Screen name="add-expense" options={{ presentation: 'modal' }} />
        <Stack.Screen name="group-form" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: {
      flex: 1,
      justifyContent: 'center',
      gap: 14,
      padding: 24,
      backgroundColor: colors.bg,
    },
  });
