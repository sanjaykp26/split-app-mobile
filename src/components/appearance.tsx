// The light or dark look, chosen in Account and remembered on this device.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import { darkTheme, lightTheme, type Colors, type Theme } from './theme';

export type AppearanceSetting = 'system' | 'light' | 'dark';

const KEY = 'duesly.appearance';

type Value = {
  theme: Theme;
  setting: AppearanceSetting;
  setSetting: (setting: AppearanceSetting) => void;
};

const AppearanceContext = createContext<Value | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  /** Null until the saved choice has been read. */
  const [setting, setSetting] = useState<AppearanceSetting | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => setSetting(saved === 'light' || saved === 'dark' ? saved : 'system'));
  }, []);

  // Makes alerts and the keyboard match. Browsers don't support this.
  useEffect(() => {
    if (setting && Platform.OS !== 'web') {
      Appearance.setColorScheme(setting === 'system' ? 'auto' : setting);
    }
  }, [setting]);

  const value = useMemo<Value | null>(() => {
    if (!setting) return null;
    const scheme = setting === 'system' ? system : setting;
    return {
      theme: scheme === 'dark' ? darkTheme : lightTheme,
      setting,
      setSetting: (next) => {
        setSetting(next);
        AsyncStorage.setItem(KEY, next).catch(() => {});
      },
    };
  }, [setting, system]);

  // Waiting avoids a flash of the wrong colours on start.
  if (!value) return null;
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): Value {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error('useAppearance must be used inside AppearanceProvider');
  return value;
}

export function useTheme(): Theme {
  return useAppearance().theme;
}

/** Styles built from the current colours. Pass a function declared outside the component. */
export function useStyles<T>(make: (colors: Colors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => make(colors), [make, colors]);
}
