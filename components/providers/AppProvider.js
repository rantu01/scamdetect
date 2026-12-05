'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { toast as sonnerToast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { translate } from '@/lib/i18n';

const AppContext = createContext(null);

const LANGUAGE_KEY = 'scamshield.language';
const THEME_KEY = 'scamshield.theme';
const listeners = new Set();

function subscribePreferences(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function readPreference(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be disabled; in-memory store still updates listeners.
  }
  listeners.forEach((callback) => callback());
}

const getLanguageSnapshot = () => (readPreference(LANGUAGE_KEY, 'en') === 'bn' ? 'bn' : 'en');
const getThemeSnapshot = () => (readPreference(THEME_KEY, 'light') === 'dark' ? 'dark' : 'light');
const getServerLanguage = () => 'en';
const getServerTheme = () => 'light';

export function AppProvider({ children }) {
  const language = useSyncExternalStore(subscribePreferences, getLanguageSnapshot, getServerLanguage);
  const theme = useSyncExternalStore(subscribePreferences, getThemeSnapshot, getServerTheme);

  useEffect(() => {
    document.documentElement.lang = language === 'bn' ? 'bn' : 'en';
    document.documentElement.dataset.theme = theme;
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [language, theme]);

  const setLanguage = useCallback((next) => {
    if (next === 'en' || next === 'bn') writePreference(LANGUAGE_KEY, next);
  }, []);

  const setTheme = useCallback((next) => {
    if (next === 'light' || next === 'dark') writePreference(THEME_KEY, next);
  }, []);

  const t = useCallback((key) => translate(language, key), [language]);

  const toast = useCallback((message, type = 'info') => {
    if (type === 'success') sonnerToast.success(message);
    else if (type === 'error') sonnerToast.error(message);
    else if (type === 'warning') sonnerToast.warning(message);
    else sonnerToast.info(message);
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage, theme, setTheme, t, toast }),
    [language, setLanguage, theme, setTheme, t, toast],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <Toaster theme={theme} position="bottom-right" />
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return context;
}
