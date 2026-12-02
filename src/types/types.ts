import { UseQueryResult } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { Animated } from 'react-native';

import { AddSymbolError, ConnectionStatus, EmptyReason, QuoteErrorReason, QuoteStatus } from '../constants/Enums';

export type Quote = {
  symbol: string;
  price: number;
  changePercent: number;
  quoteTime: number;
};

// Error only when there is no quote to show. A failed refresh keeps the last quote, marked stale.
export type QuoteState =
  | { status: QuoteStatus.Loading }
  | { status: QuoteStatus.Error; reason: QuoteErrorReason }
  | { status: QuoteStatus.Success; quote: Quote; isStale: boolean };

export type AddSymbolResult = { ok: true; symbol: string; symbols: string[] } | { ok: false; error: AddSymbolError };

export type Watchlist = {
  // Null while the saved list is still loading from storage.
  symbols: string[] | null;
  add: (symbol: string) => void;
  remove: (symbol: string) => void;
};

export type QuoteQuerySnapshot = Pick<
  UseQueryResult<Quote, Error>,
  'data' | 'dataUpdatedAt' | 'error' | 'isError' | 'isPaused' | 'failureCount' | 'failureReason'
>;

export type QuotesView = {
  states: Record<string, QuoteState>;
  lastUpdatedAt: number | null;
  isApiFailing: boolean;
};

export type AddFailure = AddSymbolError | QuoteErrorReason;

export type AddSymbolForm = {
  submit: (input: string) => Promise<boolean>;
  isChecking: boolean;
  error: AddFailure | null;
  clearError: () => void;
};

export type StockRowContentProps = {
  symbol: string;
  state: QuoteState;
  now: number;
  trailing?: ReactNode;
};

export type StockRowProps = {
  symbol: string;
  state: QuoteState;
  now: number;
  onRemove: (symbol: string) => void;
};

export type AddSymbolFormProps = {
  form: AddSymbolForm;
  isOffline: boolean;
};

export type ConnectionBannerProps = {
  status: ConnectionStatus;
  lastUpdatedAt: number | null;
  now: number;
};

export type EmptyStateProps = {
  reason: EmptyReason;
};

export type MarketSession = {
  isOpen: boolean;
  opensAt: number;
  closesAt: number;
};

export type MarketPillProps = {
  session: MarketSession;
  now: number;
};

export type RefreshQuotes = {
  isRefreshing: boolean;
  refresh: () => Promise<void>;
};

export type PriceFlash = {
  upOpacity: Animated.Value;
  downOpacity: Animated.Value;
};

export type AlpacaKeys = {
  keyId: string;
  secretKey: string;
};

export type AlpacaSnapshot = {
  price: number;
  tradeTime: number;
  iexPreviousClose: number | null;
};

export type DailyBar = {
  day: number;
  close: number;
};

export type CachedBars = {
  sessionDay: number;
  isCloseFinal: boolean;
  bars: DailyBar[];
};
