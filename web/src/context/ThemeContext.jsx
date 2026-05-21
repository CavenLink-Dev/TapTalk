import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

// Accent palette — matches the auth screen dark/mono aesthetic
export const ACCENT_THEMES = [
  { id: 'black',    label: 'Black',     bg: '#000000', fg: '#ffffff', border: 'rgba(255,255,255,0.12)' },
  { id: 'darkgray', label: 'Dark Gray', bg: '#1C1C1E', fg: '#ffffff', border: 'rgba(255,255,255,0.10)' },
  { id: 'gray',     label: 'Gray',      bg: '#3A3A3C', fg: '#ffffff', border: 'rgba(255,255,255,0.14)' },
  { id: 'white',    label: 'White',     bg: '#FFFFFF', fg: '#000000', border: 'rgba(0,0,0,0.12)' },
];

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('vocalink-theme') || 'dark';
  });
  const [accentTheme, setAccentThemeState] = useState(() => {
    return localStorage.getItem('vocalink-accent') || 'darkgray';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('vocalink-theme', theme);
    root.style.colorScheme = theme;
  }, [theme]);

  const setAccentTheme = (id) => {
    setAccentThemeState(id);
    localStorage.setItem('vocalink-accent', id);
  };

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, accentTheme, setAccentTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}