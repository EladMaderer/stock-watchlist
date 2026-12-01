import { round } from 'lodash';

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
