import { isFinite, isNumber, isPlainObject } from 'lodash';

const SYMBOL_PATTERN = /^[A-Z]{1,5}(\.[A-Z]{1,2})?$/;

export const isRecord = (value: unknown): value is Record<string, unknown> => isPlainObject(value);

export const isFiniteNumber = (value: unknown): value is number => isNumber(value) && isFinite(value);

export const isValidSymbol = (symbol: string): boolean => SYMBOL_PATTERN.test(symbol);
