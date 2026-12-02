import { find, isArray, isNull, isString, last } from 'lodash';

import { PERCENT } from '../constants/Constants';
import { AlpacaSnapshot, DailyBar, Quote } from '../types/types';
import { getSessionCloseTime, toMarketDay } from './market';
import { isFiniteNumber, isRecord } from './utils';

const parseTime = (value: unknown): number | null => {
  const time = isString(value) ? Date.parse(value) : NaN;

  return isFiniteNumber(time) ? time : null;
};

const parsePositive = (value: unknown): number | null => (isFiniteNumber(value) && value > 0 ? value : null);

export const parseAlpacaSnapshot = (raw: unknown): AlpacaSnapshot | null => {
  if (!isRecord(raw) || !isRecord(raw.latestTrade)) {
    return null;
  }

  const price = parsePositive(raw.latestTrade.p);
  const tradeTime = parseTime(raw.latestTrade.t);

  if (price === null || tradeTime === null) {
    return null;
  }

  const iexPreviousClose = isRecord(raw.prevDailyBar) ? parsePositive(raw.prevDailyBar.c) : null;

  return { price, tradeTime, iexPreviousClose };
};

export const parseDailyBars = (raw: unknown): DailyBar[] | null => {
  if (!isRecord(raw) || !(isArray(raw.bars) || isNull(raw.bars))) {
    return null;
  }

  const bars: DailyBar[] = [];

  for (const bar of raw.bars ?? []) {
    const time = isRecord(bar) ? parseTime(bar.t) : null;
    const close = isRecord(bar) ? parsePositive(bar.c) : null;

    if (time !== null && close !== null) {
      bars.push({ day: toMarketDay(time), close });
    }
  }

  return bars;
};

// The reference is the last full trading day before the trade's own New York date,
// so today's partial bar is never used, whatever time of day the trade happened.
export const pickPreviousClose = (bars: DailyBar[], tradeDay: number): number | null =>
  last(bars.filter((bar) => bar.day < tradeDay))?.close ?? null;

const buildQuote = (symbol: string, price: number, quoteTime: number, previousClose: number): Quote => ({
  symbol,
  price,
  changePercent: ((price - previousClose) / previousClose) * PERCENT,
  quoteTime,
});

export const toQuote = (symbol: string, snapshot: AlpacaSnapshot, previousClose: number | null): Quote | null =>
  previousClose === null ? null : buildQuote(symbol, snapshot.price, snapshot.tradeTime, previousClose);

// After the close: the session's official close against the one before, as other quote sites show it.
export const toClosedQuote = (symbol: string, bars: DailyBar[], sessionDay: number): Quote | null => {
  const sessionBar = find(bars, (bar) => bar.day === sessionDay);
  const previousClose = pickPreviousClose(bars, sessionDay);

  if (sessionBar === undefined || previousClose === null) {
    return null;
  }

  return buildQuote(symbol, sessionBar.close, getSessionCloseTime(sessionDay), previousClose);
};
