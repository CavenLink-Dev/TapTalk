// VocaLink Theme Provider
// iOS-native: subscribes to OS color scheme + user override + high contrast.
// Merges constants/theme.ts palettes (Colors / Dark / HighContrast).
//
// Usage:
//   import { ThemeProvider, useTheme } from '@/lib/theme';
//   const { colors, scheme } = useTheme();

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import { Colors, Dark, HighContrast, Shadow, makeShadow, Sunset, SunsetDark, Ocean, OceanDark, Forest, ForestDark, Candy, CandyDark, Midnight, Aurora, AuroraDark, Galaxy, GalaxyDark, Sakura, SakuraDark } from '@/constants/theme';
import type { ThemeKey } from '@/constants/theme';
import { useAppStore } from '@/store/appStore';

type ThemeColors = { [K in keyof typeof Colors]: string };
type Scheme = 'light' | 'dark';

interface ThemeValue {
  colors: ThemeColors;
  scheme: Scheme;
  highContrast: boolean;
  themeKey: ThemeKey;
}

// Theme-aware shadow palette. Use this in components instead of the
// constant `Shadow` so cards still read as elevated in dark mode.
export function useThemedShadow(): typeof Shadow {
  const { scheme } = useTheme();
  return makeShadow(scheme);
}

const LightTheme: ThemeValue = {
  colors: { ...Colors },
  scheme: 'light',
  highContrast: false,
  themeKey: 'light',
};

const ThemeContext = createContext<ThemeValue>(LightTheme);

// Extended palette overrides — dark-scheme palettes
const DARK_OVERRIDES = new Set<ThemeKey>(['dark', 'midnight', 'sunsetDark', 'oceanDark', 'forestDark', 'candyDark', 'auroraDark', 'galaxyDark', 'sakuraDark']);

function buildTheme(mode: ThemeKey, systemScheme: ColorSchemeName, highContrast: boolean, customAccent: string | null): ThemeValue {
  const resolved = mode === 'system'
    ? (systemScheme === 'dark' ? 'dark' : 'light')
    : mode;

  const scheme: Scheme = DARK_OVERRIDES.has(resolved as ThemeKey) ? 'dark' : 'light';

  // Start from base light or dark
  let colors: ThemeColors = scheme === 'dark' ? { ...Colors, ...Dark } : { ...Colors };

  // Overlay extended palette
  if (resolved === 'sunset')     colors = { ...colors, ...Sunset };
  if (resolved === 'sunsetDark') colors = { ...Colors, ...Dark, ...SunsetDark };
  if (resolved === 'ocean')      colors = { ...colors, ...Ocean };
  if (resolved === 'oceanDark')  colors = { ...Colors, ...Dark, ...OceanDark };
  if (resolved === 'forest')     colors = { ...colors, ...Forest };
  if (resolved === 'forestDark') colors = { ...Colors, ...Dark, ...ForestDark };
  if (resolved === 'candy')      colors = { ...colors, ...Candy };
  if (resolved === 'candyDark')  colors = { ...Colors, ...Dark, ...CandyDark };
  if (resolved === 'midnight')   colors = { ...colors, ...Midnight };
  if (resolved === 'aurora')     colors = { ...colors, ...Aurora };
  if (resolved === 'auroraDark') colors = { ...Colors, ...Dark, ...AuroraDark };
  if (resolved === 'galaxy')     colors = { ...colors, ...Galaxy };
  if (resolved === 'galaxyDark') colors = { ...Colors, ...Dark, ...GalaxyDark };
  if (resolved === 'sakura')     colors = { ...colors, ...Sakura };
  if (resolved === 'sakuraDark') colors = { ...Colors, ...Dark, ...SakuraDark };

  if (highContrast) colors = { ...colors, ...HighContrast };

  // Custom user accent overrides primary across the app
  if (customAccent && /^#?[0-9a-fA-F]{6}$/.test(customAccent)) {
    const hex = customAccent.startsWith('#') ? customAccent : `#${customAccent}`;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const lighter = `rgba(${r},${g},${b},${scheme === 'dark' ? 0.22 : 0.14})`;
    // Darken by ~22% for primaryDark
    const dark = (v: number) => Math.max(0, Math.round(v * 0.78));
    const primaryDark = `#${dark(r).toString(16).padStart(2,'0')}${dark(g).toString(16).padStart(2,'0')}${dark(b).toString(16).padStart(2,'0')}`;
    colors = {
      ...colors,
      primary: hex,
      primaryLight: lighter,
      primaryDark,
      searchBg: `rgba(${r},${g},${b},0.08)`,
      searchBorder: `rgba(${r},${g},${b},0.18)`,
      border: `rgba(${r},${g},${b},0.16)`,
      separator: `rgba(${r},${g},${b},0.22)`,
    };
  }

  return { colors, scheme, highContrast, themeKey: resolved as ThemeKey };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeMode = useAppStore((s) => s.themeMode) as ThemeKey;
  const highContrast = useAppStore((s) => s.highContrastEnabled);
  const customAccent = useAppStore((s) => s.customAccent);

  const [systemScheme, setSystemScheme] = useState<ColorSchemeName>(
    Appearance.getColorScheme(),
  );

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  const value = useMemo<ThemeValue>(
    () => buildTheme(themeMode, systemScheme, highContrast, customAccent),
    [themeMode, systemScheme, highContrast, customAccent],
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
