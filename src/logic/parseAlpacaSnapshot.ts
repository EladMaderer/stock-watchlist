import { isString } from 'lodash';

import { PERCENT } from '../constants/Constants';
import { Quote } from '../types/types';
import { isFiniteNumber, isRecord } from './utils';

// Price is the latest IEX trade; the change is measured against IEX's previous daily close.
export const parseAlpacaSnapshot = (symbol: string, raw: unknown): Quote | null => {
  if (!isRecord(raw) || !isRecord(raw.latestTrade) || !isRecord(raw.prevDailyBar)) {
    return null;
  }

  const { p: price, t: tradeTime } = raw.latestTrade;
  const { c: previousClose } = raw.prevDailyBar;

  if (
    !isFiniteNumber(price) ||
    price <= 0 ||
    !isFiniteNumber(previousClose) ||
    previousClose <= 0 ||
    !isString(tradeTime)
  ) {
    return null;
  }

  const quoteTime = Date.parse(tradeTime);

  if (!isFiniteNumber(quoteTime)) {
    return null;
  }

  return { symbol, price, changePercent: ((price - previousClose) / previousClose) * PERCENT, quoteTime };
};
