import {
  CLOSED_POLL_INTERVAL_MS,
  POLL_INTERVAL_MS,
  REQUEST_TIMEOUT_MS,
  STALE_AFTER_MS,
} from '../../src/constants/Constants';
import {
  getLatestSessionDay,
  getMarketSession,
  getPollInterval,
  isCloseFinal,
  toMarketDay,
} from '../../src/logic/market';

const utc = (month: number, day: number, hour: number, minute = 0) => Date.UTC(2026, month - 1, day, hour, minute);

describe('getMarketSession', () => {
  it.each([
    ['a Tuesday morning, during the session (EST)', utc(12, 1, 15), true, utc(12, 1, 14, 30), utc(12, 1, 21)],
    ['a Tuesday before the open', utc(12, 1, 13), false, utc(12, 1, 14, 30), utc(12, 1, 21)],
    ['the exact closing minute, which is closed', utc(12, 1, 21), false, utc(12, 2, 14, 30), utc(12, 2, 21)],
    ['Friday evening, so Monday is next', utc(12, 4, 22), false, utc(12, 7, 14, 30), utc(12, 7, 21)],
    ['a Saturday', utc(12, 5, 12), false, utc(12, 7, 14, 30), utc(12, 7, 21)],
    ['the evening before Thanksgiving, which is skipped', utc(11, 25, 22), false, utc(11, 27, 14, 30), utc(11, 27, 21)],
    ['on Thanksgiving itself', utc(11, 26, 15), false, utc(11, 27, 14, 30), utc(11, 27, 21)],
    [
      'Christmas Eve evening, over the holiday and weekend',
      utc(12, 24, 22),
      false,
      utc(12, 28, 14, 30),
      utc(12, 28, 21),
    ],
    ['a summer morning, during the session (EDT)', utc(7, 15, 14), true, utc(7, 15, 13, 30), utc(7, 15, 20)],
    ['the Friday before clocks go forward', utc(3, 6, 22), false, utc(3, 9, 13, 30), utc(3, 9, 20)],
    ['the Friday before clocks go back', utc(10, 30, 21), false, utc(11, 2, 14, 30), utc(11, 2, 21)],
    ['the evening before the Juneteenth closure', utc(6, 18, 21), false, utc(6, 22, 13, 30), utc(6, 22, 20)],
  ])('%s', (_label, now, isOpen, opensAt, closesAt) => {
    expect(getMarketSession(now)).toEqual({ isOpen, opensAt, closesAt });
  });
});

describe('toMarketDay', () => {
  it.each([
    ['a New York afternoon', Date.UTC(2026, 11, 1, 20, 0), Date.UTC(2026, 11, 1)],
    ['late evening in New York, already the next day in UTC', Date.UTC(2026, 11, 2, 3, 0), Date.UTC(2026, 11, 1)],
    ['just after midnight in New York', Date.UTC(2026, 11, 2, 5, 30), Date.UTC(2026, 11, 2)],
    ["a daily bar's timestamp", Date.parse('2026-11-30T05:00:00Z'), Date.UTC(2026, 10, 30)],
  ])('%s', (_label, time, expected) => {
    expect(toMarketDay(time)).toBe(expected);
  });
});

describe('getLatestSessionDay', () => {
  const day = (month: number, date: number) => Date.UTC(2026, month - 1, date);

  it.each([
    ['during the session', utc(12, 1, 15), day(12, 1)],
    ['after the close', utc(12, 1, 22), day(12, 1)],
    ['the next morning, before the open', utc(12, 2, 13), day(12, 1)],
    ['on a Saturday', utc(12, 5, 12), day(12, 4)],
    ['Monday before the open', utc(12, 7, 13), day(12, 4)],
    ['the day after Thanksgiving, before the open', utc(11, 27, 13), day(11, 25)],
  ])('%s', (_label, now, expected) => {
    expect(getLatestSessionDay(now)).toBe(expected);
  });
});

describe('isCloseFinal', () => {
  const tuesday = Date.UTC(2026, 11, 1);

  it.each([
    ['during the session', utc(12, 1, 15), false],
    ['at the bell', utc(12, 1, 21), false],
    ['20 minutes after the bell', utc(12, 1, 21, 20), false],
    ['21 minutes after the bell', utc(12, 1, 21, 21), true],
    ['the next morning', utc(12, 2, 13), true],
  ])('%s', (_label, now, expected) => {
    expect(isCloseFinal(tuesday, now)).toBe(expected);
  });
});

describe('getPollInterval', () => {
  it.each([
    ['during the session', utc(12, 1, 15), POLL_INTERVAL_MS],
    ['after the close', utc(12, 1, 22), CLOSED_POLL_INTERVAL_MS],
    ['on a Saturday', utc(12, 5, 12), CLOSED_POLL_INTERVAL_MS],
  ])('%s', (_label, now, expected) => {
    expect(getPollInterval(now)).toBe(expected);
  });

  it('polls often enough that a working row never turns stale between polls', () => {
    expect(CLOSED_POLL_INTERVAL_MS + REQUEST_TIMEOUT_MS).toBeLessThan(STALE_AFTER_MS);
  });
});
