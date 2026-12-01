import { PriceDirection } from '../../src/constants/Enums';
import { formatPercent, formatPrice, getPriceDirection } from '../../src/logic/format';

describe('formatPrice', () => {
  it.each([
    [354, '354.00'],
    [261.744, '261.74'],
    [261.745, '261.75'],
    [1234.5, '1,234.50'],
    [0.5, '0.50'],
  ])('%p -> %p', (price, expected) => {
    expect(formatPrice(price)).toBe(expected);
  });
});

describe('getPriceDirection', () => {
  it.each([
    [1.2662, PriceDirection.Up],
    [0.005, PriceDirection.Up],
    [-1.1464, PriceDirection.Down],
    [-0.005, PriceDirection.Down],
    [0, PriceDirection.Flat],
    [0.004, PriceDirection.Flat],
    [-0.004, PriceDirection.Flat],
  ])('%p -> %p', (changePercent, expected) => {
    expect(getPriceDirection(changePercent)).toBe(expected);
  });
});

describe('formatPercent', () => {
  it.each([
    [1.2662, '▲ +1.27%'],
    [7.3465, '▲ +7.35%'],
    [-1.1464, '▼ -1.15%'],
    [-0.5, '▼ -0.50%'],
    [0, '0.00%'],
    [0.005, '▲ +0.01%'],
    [-0.005, '▼ -0.01%'],
    [0.004, '0.00%'],
    [-0.004, '0.00%'],
    [12.3456, '▲ +12.35%'],
  ])('%p -> %p', (changePercent, expected) => {
    expect(formatPercent(changePercent)).toBe(expected);
  });
});
