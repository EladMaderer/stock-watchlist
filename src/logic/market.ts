import { includes } from 'lodash';

import {
  CLOSE_SETTLE_MS,
  CLOSED_POLL_INTERVAL_MS,
  MARKET_CLOCK_FORMAT,
  MARKET_CLOSE_MINUTES,
  MARKET_HOLIDAYS,
  MARKET_OPEN_MINUTES,
  MINUTES_PER_HOUR,
  MS_PER_DAY,
  MS_PER_MINUTE,
  POLL_INTERVAL_MS,
  SIP_DELAY_MS,
} from '../constants/Constants';
import { Strings } from '../constants/Strings';
import { MarketSession } from '../types/types';

const SATURDAY = 6;
const SUNDAY = 0;

const marketClock = new Intl.DateTimeFormat(Strings.format.locale, MARKET_CLOCK_FORMAT);

// New York's wall clock at a moment: its calendar day (as a UTC-midnight key) and minutes since midnight.
const toMarketClock = (time: number): { day: number; minutes: number } => {
  const parts = Object.fromEntries(marketClock.formatToParts(time).map(({ type, value }) => [type, value]));

  return {
    day: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
    minutes: Number(parts.hour) * MINUTES_PER_HOUR + Number(parts.minute),
  };
};

const offsetAt = (time: number): number => {
  const { day, minutes } = toMarketClock(time);

  return day + minutes * MS_PER_MINUTE - Math.floor(time / MS_PER_MINUTE) * MS_PER_MINUTE;
};

// Converts a New York wall time to a moment. The second pass corrects for a DST change in between.
const toMoment = (day: number, minutes: number): number => {
  const wallTime = day + minutes * MS_PER_MINUTE;

  return wallTime - offsetAt(wallTime - offsetAt(wallTime));
};

// A New York calendar day as a UTC-midnight key, comparable across time zones.
export const toMarketDay = (time: number): number => toMarketClock(time).day;

const isTradingDay = (day: number): boolean => {
  const weekday = new Date(day).getUTCDay();

  return weekday !== SATURDAY && weekday !== SUNDAY && !includes(MARKET_HOLIDAYS, day);
};

const toSession = (day: number, isOpen: boolean): MarketSession => ({
  isOpen,
  opensAt: toMoment(day, MARKET_OPEN_MINUTES),
  closesAt: toMoment(day, MARKET_CLOSE_MINUTES),
});

export const getMarketSession = (now: number): MarketSession => {
  const { day, minutes } = toMarketClock(now);

  if (isTradingDay(day) && minutes < MARKET_CLOSE_MINUTES) {
    return toSession(day, minutes >= MARKET_OPEN_MINUTES);
  }

  let nextDay = day + MS_PER_DAY;

  while (!isTradingDay(nextDay)) {
    nextDay += MS_PER_DAY;
  }

  return toSession(nextDay, false);
};

// The most recent trading day whose session has started: today once the bell rings, otherwise an earlier day.
export const getLatestSessionDay = (now: number): number => {
  const { day, minutes } = toMarketClock(now);

  let sessionDay = minutes >= MARKET_OPEN_MINUTES ? day : day - MS_PER_DAY;

  while (!isTradingDay(sessionDay)) {
    sessionDay -= MS_PER_DAY;
  }

  return sessionDay;
};

export const getSessionCloseTime = (day: number): number => toMoment(day, MARKET_CLOSE_MINUTES);

// The day's official close is in its daily bar, and old enough for the free plan to serve it.
export const isCloseFinal = (day: number, now: number): boolean =>
  now >= getSessionCloseTime(day) + SIP_DELAY_MS + CLOSE_SETTLE_MS;

export const getPollInterval = (now: number): number =>
  getMarketSession(now).isOpen ? POLL_INTERVAL_MS : CLOSED_POLL_INTERVAL_MS;
