import { render, screen } from '@testing-library/react-native';

import { MarketPill } from '../../src/components/MarketPill';

const NOW = Date.UTC(2026, 11, 1, 15, 0);

describe('MarketPill (tests run in UTC)', () => {
  it('says when an open market closes', async () => {
    const session = { isOpen: true, opensAt: Date.UTC(2026, 11, 1, 14, 30), closesAt: Date.UTC(2026, 11, 1, 21) };

    await render(<MarketPill session={session} now={NOW} />);

    expect(screen.getByText('Market open · closes 21:00')).toBeOnTheScreen();
  });

  it('says when a closed market opens later today', async () => {
    const session = { isOpen: false, opensAt: Date.UTC(2026, 11, 1, 17), closesAt: Date.UTC(2026, 11, 1, 21) };

    await render(<MarketPill session={session} now={NOW} />);

    expect(screen.getByText('Market closed · opens 17:00')).toBeOnTheScreen();
  });

  it('names the day when the market opens on another day', async () => {
    const session = { isOpen: false, opensAt: Date.UTC(2026, 11, 7, 14, 30), closesAt: Date.UTC(2026, 11, 7, 21) };

    await render(<MarketPill session={session} now={NOW} />);

    expect(screen.getByText('Market closed · opens Mon 14:30')).toBeOnTheScreen();
  });
});
