import { round } from 'lodash';

import { MONTH_AND_DAY_FORMAT, TIME_OF_DAY_FORMAT } from '../constants/Constants';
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
const monthAndDay = new Intl.DateTimeFormat(Strings.format.locale, MONTH_AND_DAY_FORMAT);

export const describeChange = (changePercent: number): string => {
  const direction = getPriceDirection(changePercent);

  if (direction === PriceDirection.Flat) {
    return SPOKEN_DIRECTION[direction];
  }

  return `${SPOKEN_DIRECTION[direction]} ${twoDecimals.format(Math.abs(changePercent))}${Strings.format.percentSign}`;
};

// Time only for today; older quotes (a weekend, a holiday) also show the date.
export const formatAsOf = (time: number, now: number): string => {
  const isToday = new Date(time).toDateString() === new Date(now).toDateString();

  return isToday ? timeOfDay.format(time) : `${monthAndDay.format(time)}, ${timeOfDay.format(time)}`;
};
