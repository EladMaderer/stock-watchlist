import { PriceDirection } from '../../src/constants/Enums';
import {
  describeChange,
  formatAgo,
  formatAsOf,
  formatPercent,
  formatPrice,
  formatTime,
  formatUpcoming,
  getPriceDirection,
} from '../../src/logic/format';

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

describe('describeChange', () => {
  it.each([
    [1.2662, 'up 1.27%'],
    [-1.1464, 'down 1.15%'],
    [0, 'unchanged'],
    [0.004, 'unchanged'],
  ])('%p -> %p', (changePercent, expected) => {
    expect(describeChange(changePercent)).toBe(expected);
  });
});

describe('formatAsOf (tests run in UTC)', () => {
  const now = Date.UTC(2026, 11, 1, 15, 0);

  it.each([
    ['earlier today, with seconds', Date.UTC(2026, 11, 1, 9, 5, 7), '09:05:07'],
    ['midnight today', Date.UTC(2026, 11, 1, 0, 0), '00:00:00'],
    ['yesterday, so the date is shown', Date.UTC(2026, 10, 30, 21, 0), 'Nov 30, 21:00'],
    ['last Friday close, seen on Sunday', Date.UTC(2026, 10, 27, 21, 0), 'Nov 27, 21:00'],
  ])('%s', (_label, time, expected) => {
    expect(formatAsOf(time, now)).toBe(expected);
  });
});

describe('formatTime and formatUpcoming (tests run in UTC)', () => {
  const now = Date.UTC(2026, 11, 1, 15, 0);

  it('formats a time of day', () => {
    expect(formatTime(Date.UTC(2026, 11, 1, 14, 30))).toBe('14:30');
  });

  it.each([
    ['later today', Date.UTC(2026, 11, 1, 21, 0), '21:00'],
    ['tomorrow', Date.UTC(2026, 11, 2, 14, 30), 'Wed 14:30'],
    ['next Monday', Date.UTC(2026, 11, 7, 14, 30), 'Mon 14:30'],
  ])('%s', (_label, time, expected) => {
    expect(formatUpcoming(time, now)).toBe(expected);
  });
});

describe('formatAgo', () => {
  const now = 1_000_000;

  it.each([
    ['just now', now, '0s ago'],
    ['3 seconds', now - 3_000, '3s ago'],
    ['rounds to the nearest second', now - 2_600, '3s ago'],
    ['59 seconds', now - 59_000, '59s ago'],
    ['a minute', now - 60_000, '1 min ago'],
    ['five and a half minutes', now - 330_000, '5 min ago'],
    ['a clock slightly behind the data', now + 500, '0s ago'],
  ])('%s -> %p', (_label, time, expected) => {
    expect(formatAgo(time, now)).toBe(expected);
  });
});
