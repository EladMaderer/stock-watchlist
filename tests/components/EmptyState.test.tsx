import { render, screen } from '@testing-library/react-native';

import { EmptyState } from '../../src/components/EmptyState';
import { EmptyReason } from '../../src/constants/Enums';

describe('EmptyState', () => {
  it.each([
    [EmptyReason.NoSymbols, 'Your watchlist is empty', 'Add a stock symbol above to start tracking prices.'],
    [EmptyReason.OfflineNoData, "You're offline", 'Prices will load as soon as you reconnect.'],
  ])('explains %p', async (reason, title, body) => {
    await render(<EmptyState reason={reason} />);

    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(screen.getByText(body)).toBeOnTheScreen();
  });
});
