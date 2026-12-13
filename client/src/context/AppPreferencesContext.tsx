import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Category } from '@nomad/shared';

export type Currency = 'MAD' | 'EUR';
export type ThemeMode = 'light' | 'dark';

const MAD_PER_EUR = 10.9;

export interface ReservationDraft {
  listingId?: string;
  listingTitle: string;
  category?: Category;
  pricePerDay?: number;
  unitLabel?: 'jour' | 'nuit';
  neighborhood?: string;
  startDate?: string;
  endDate?: string;
  minDays?: number;
  cleaningFeeMad?: number;
  promoCode?: string;
}

interface AppPreferencesValue {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  formatPrice: (madAmount: number, overrideCurrency?: Currency) => string;
  convertToEur: (madAmount: number) => number;
  reservationDraft: ReservationDraft | null;
  openReservationModal: (draft: ReservationDraft) => void;
  closeReservationModal: () => void;
}

const AppPreferencesContext = createContext<AppPreferencesValue | null>(null);

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('MAD');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [reservationDraft, setReservationDraft] = useState<ReservationDraft | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const value = useMemo<AppPreferencesValue>(() => {
    const convertToEur = (madAmount: number) => Math.round(madAmount / MAD_PER_EUR);
    const formatPrice = (madAmount: number, overrideCurrency?: Currency) => {
      const active = overrideCurrency ?? currency;
      if (active === 'EUR') {
        return `${convertToEur(madAmount).toLocaleString('fr-FR')} €`;
      }
      return `${madAmount.toLocaleString('fr-FR')} MAD`;
    };

    return {
      currency,
      setCurrency,
      theme,
      setTheme,
      toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
      formatPrice,
      convertToEur,
      reservationDraft,
      openReservationModal: (draft) => setReservationDraft(draft),
      closeReservationModal: () => setReservationDraft(null),
    };
  }, [currency, theme, reservationDraft]);

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error('useAppPreferences must be used within AppPreferencesProvider');
  }
  return ctx;
}
