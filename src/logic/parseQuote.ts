import { isString } from 'lodash';

import { Quote } from '../types/types';
import { isFiniteNumber, isRecord } from './utils';

export const parseQuote = (raw: unknown): Quote | null => {
  if (!isRecord(raw)) {
    return null;
  }

  const { symbol, price, changePercent, quoteTime } = raw;

  if (
    !isString(symbol) ||
    !isFiniteNumber(price) ||
    price <= 0 ||
    !isFiniteNumber(changePercent) ||
    !isFiniteNumber(quoteTime)
  ) {
    return null;
  }

  return { symbol, price, changePercent, quoteTime };
};
