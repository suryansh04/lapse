import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './themeContext';

// Also read by the inline script in index.html; keep the two in step.
const STORAGE_KEY = 'lapse-theme';

// The inline script in index.html already chose the theme before the first paint.
const readInitialTheme = () =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

// Adapted from the Watermelon UI Astrix theme provider (MIT licence).
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(
    () => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark')),
    [],
  );

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
