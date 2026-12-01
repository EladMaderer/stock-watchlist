import { round } from 'lodash';

import {
  MONTH_AND_DAY_FORMAT,
  MS_PER_SECOND,
  SECONDS_PER_MINUTE,
  TIME_OF_DAY_FORMAT,
  TIME_WITH_SECONDS_FORMAT,
  WEEKDAY_FORMAT,
} from '../constants/Constants';
import { PriceDirection } from '../constants/Enums';
import { Strings } from '../constants/Strings';

const DISPLAY_DECIMALS = 2;

const twoDecimals = new Intl.NumberFormat(Strings.format.locale, {
  minimumFractionDigits: DISPLAY_DECIMALS,
  maximumFractionDigits: DISPLAY_DECIMALS,
});

const SIGN_BY_DIRECTION: Record<PriceDirection, string> = {
  [PriceDirection.Up]: Strings.format.plusSign,
  [PriceDirection.Down]: Strings.format.minusSign,
  [PriceDirection.Flat]: Strings.empty,
};

const ARROW_BY_DIRECTION: Record<PriceDirection, string> = {
  [PriceDirection.Up]: Strings.format.upArrow,
  [PriceDirection.Down]: Strings.format.downArrow,
  [PriceDirection.Flat]: Strings.empty,
};

export const formatPrice = (price: number): string => twoDecimals.format(price);

// Decided from the displayed (rounded, absolute) value, so a change shown as 0.00% is flat.
export const getPriceDirection = (changePercent: number): PriceDirection => {
  if (round(Math.abs(changePercent), DISPLAY_DECIMALS) === 0) {
    return PriceDirection.Flat;
  }

  return changePercent > 0 ? PriceDirection.Up : PriceDirection.Down;
};

export const formatPercent = (changePercent: number): string => {
  const direction = getPriceDirection(changePercent);
  const value = `${SIGN_BY_DIRECTION[direction]}${twoDecimals.format(Math.abs(changePercent))}${Strings.format.percentSign}`;

  return direction === PriceDirection.Flat ? value : `${ARROW_BY_DIRECTION[direction]} ${value}`;
};

const SPOKEN_DIRECTION: Record<PriceDirection, string> = {
  [PriceDirection.Up]: Strings.format.up,
  [PriceDirection.Down]: Strings.format.down,
  [PriceDirection.Flat]: Strings.format.unchanged,
};

const timeOfDay = new Intl.DateTimeFormat(Strings.format.locale, TIME_OF_DAY_FORMAT);
const timeWithSeconds = new Intl.DateTimeFormat(Strings.format.locale, TIME_WITH_SECONDS_FORMAT);
const monthAndDay = new Intl.DateTimeFormat(Strings.format.locale, MONTH_AND_DAY_FORMAT);
const weekday = new Intl.DateTimeFormat(Strings.format.locale, WEEKDAY_FORMAT);

const isSameLocalDay = (time: number, now: number): boolean =>
  new Date(time).toDateString() === new Date(now).toDateString();

export const describeChange = (changePercent: number): string => {
  const direction = getPriceDirection(changePercent);

  if (direction === PriceDirection.Flat) {
    return SPOKEN_DIRECTION[direction];
  }

  return `${SPOKEN_DIRECTION[direction]} ${twoDecimals.format(Math.abs(changePercent))}${Strings.format.percentSign}`;
};

// Time only for today; older quotes (a weekend, a holiday) also show the date.
// Seconds for today's quotes, so the data's freshness is visible; the date for older ones.
export const formatAsOf = (time: number, now: number): string =>
  isSameLocalDay(time, now)
    ? timeWithSeconds.format(time)
    : `${monthAndDay.format(time)}, ${timeOfDay.format(time)}`;

export const formatTime = (time: number): string => timeOfDay.format(time);

// For a moment within the coming week: "16:30" today, "Mon 16:30" otherwise.
export const formatUpcoming = (time: number, now: number): string =>
  isSameLocalDay(time, now) ? timeOfDay.format(time) : `${weekday.format(time)} ${timeOfDay.format(time)}`;

export const formatAgo = (time: number, now: number): string => {
  const seconds = Math.max(0, Math.round((now - time) / MS_PER_SECOND));

  return seconds < SECONDS_PER_MINUTE
    ? Strings.ago.seconds(seconds)
    : Strings.ago.minutes(Math.floor(seconds / SECONDS_PER_MINUTE));
};
