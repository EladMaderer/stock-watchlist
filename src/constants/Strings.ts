import { MAX_SYMBOLS } from './Constants';
import { AddSymbolError, ConnectionStatus, EmptyReason, QuoteErrorReason } from './Enums';

export const Strings = {
  empty: '',
  storage: {
    saveFailed: 'Could not save the watchlist',
  },
  exitDialog: {
    backPressEvent: 'hardwareBackPress',
    title: 'Exit Stock Watchlist?',
    message: 'Your watchlist is saved.',
    cancel: 'Cancel',
    exit: 'Exit',
  },
  appState: {
    changeEvent: 'change',
    active: 'active',
  },
  format: {
    locale: 'en-US',
    upArrow: '▲',
    downArrow: '▼',
    plusSign: '+',
    minusSign: '-',
    percentSign: '%',
    up: 'up',
    down: 'down',
    unchanged: 'unchanged',
  },
  row: {
    loading: 'Loading...',
    stale: 'Stale',
    asOf: 'as of',
    remove: 'Remove',
    removeIcon: '✕',
    removeActionName: 'remove',
    errors: {
      [QuoteErrorReason.InvalidSymbol]: 'Invalid symbol',
      [QuoteErrorReason.NotFound]: 'Not found',
      [QuoteErrorReason.NotAvailable]: 'Not on the free plan',
      [QuoteErrorReason.RateLimited]: 'Unavailable',
      [QuoteErrorReason.Timeout]: 'Unavailable',
      [QuoteErrorReason.Network]: 'Unavailable',
      [QuoteErrorReason.Server]: 'Unavailable',
      [QuoteErrorReason.InvalidResponse]: 'Unavailable',
    },
  },
  addForm: {
    inputLabel: 'Stock symbol',
    placeholder: 'Ticker, e.g. META',
    addButton: 'Add',
    checking: 'Checking symbol',
    offlineHint: 'Connect to the internet to add stocks.',
    errors: {
      [AddSymbolError.Invalid]: 'Use 1 to 5 letters, like META.',
      [AddSymbolError.Duplicate]: 'That stock is already in your list.',
      [AddSymbolError.ListFull]: `This demo tracks up to ${MAX_SYMBOLS} stocks to stay within the free data plan's limits. Remove one to add another.`,
      [QuoteErrorReason.InvalidSymbol]: 'Use 1 to 5 letters, like META.',
      [QuoteErrorReason.NotFound]: 'No stock found with that symbol.',
      [QuoteErrorReason.NotAvailable]: "That stock isn't available on the free data plan.",
      [QuoteErrorReason.RateLimited]: 'Too many requests right now. Try again in a minute.',
      [QuoteErrorReason.Timeout]: "Couldn't check that symbol. Try again.",
      [QuoteErrorReason.Network]: "Couldn't check that symbol. Try again.",
      [QuoteErrorReason.Server]: "Couldn't check that symbol. Try again.",
      [QuoteErrorReason.InvalidResponse]: "Couldn't check that symbol. Try again.",
    },
  },
  header: {
    title: 'Watchlist',
    subtitle: 'US stocks',
    checkedAgo: (ago: string) => `US stocks · Checked ${ago}`,
  },
  ago: {
    seconds: (seconds: number) => `${seconds}s ago`,
    minutes: (minutes: number) => `${minutes} min ago`,
  },
  market: {
    open: (closesAt: string) => `Market open · closes ${closesAt}`,
    closed: (opensAt: string) => `Market closed · opens ${opensAt}`,
    hours: (opensAt: string, closesAt: string) => `US market hours ${opensAt}-${closesAt} local time`,
  },
  status: {
    [ConnectionStatus.Online]: 'Live',
    [ConnectionStatus.Offline]: 'Offline',
    [ConnectionStatus.ApiFailing]: 'Delayed',
  },
  banner: {
    offline: 'Reconnecting...',
    offlineWithTime: (time: string) => `Showing prices from ${time}. Reconnecting...`,
    delayed: 'Prices delayed. Retrying...',
  },
  emptyState: {
    [EmptyReason.NoSymbols]: {
      title: 'Your watchlist is empty',
      body: 'Add a stock symbol above to start tracking prices.',
    },
    [EmptyReason.OfflineNoData]: {
      title: "You're offline",
      body: 'Prices will load as soon as you reconnect.',
    },
  },
} as const;
