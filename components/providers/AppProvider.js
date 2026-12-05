'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Check, Info, TriangleAlert, X } from 'lucide-react';
import { translate } from '@/lib/i18n';

const AppContext = createContext(null);

const LANGUAGE_KEY = 'scamsathi.language';
const THEME_KEY = 'scamsathi.theme';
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
const getThemeSnapshot = () => (readPreference(THEME_KEY, 'dark') === 'light' ? 'light' : 'dark');
const getServerLanguage = () => 'en';
const getServerTheme = () => 'dark';

export function AppProvider({ children }) {
  const language = useSyncExternalStore(subscribePreferences, getLanguageSnapshot, getServerLanguage);
  const theme = useSyncExternalStore(subscribePreferences, getThemeSnapshot, getServerTheme);
  const [toasts, setToasts] = useState([]);
  const timers = useRef([]);

  useEffect(() => {
    document.documentElement.lang = language === 'bn' ? 'bn' : 'en';
    document.documentElement.dataset.theme = theme;
  }, [language, theme]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const setLanguage = useCallback((next) => {
    if (next === 'en' || next === 'bn') writePreference(LANGUAGE_KEY, next);
  }, []);

  const setTheme = useCallback((next) => {
    if (next === 'light' || next === 'dark') writePreference(THEME_KEY, next);
  }, []);

  const t = useCallback((key) => translate(language, key), [language]);

  const toast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((current) => [...current, { id, message, type }].slice(-4));
    const timer = setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
      timers.current = timers.current.filter((item) => item !== timer);
    }, 5000);
    timers.current.push(timer);
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage, theme, setTheme, t, toast }),
    [language, setLanguage, theme, setTheme, t, toast],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const Icon = item.type === 'success' ? Check : item.type === 'error' ? TriangleAlert : Info;
          return (
            <div
              key={item.id}
              role={item.type === 'error' ? 'alert' : 'status'}
              className="panel pointer-events-auto flex max-w-sm items-start gap-3 px-4 py-3 text-sm"
            >
              <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-low" />
              <span className="flex-1">{item.message}</span>
              <button
                type="button"
                className="btn-quiet -mx-1 -my-1 px-2 py-1 text-xs"
                aria-label="Dismiss notification"
                onClick={() => setToasts((current) => current.filter((entry) => entry.id !== item.id))}
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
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
