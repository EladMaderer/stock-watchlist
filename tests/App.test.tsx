import { render, screen } from '@testing-library/react-native';

import { App } from '../App';
import { fetchQuote } from '../src/api/fetchQuote';
import { queryClient } from '../src/api/queryClient';

jest.mock('../src/api/fetchQuote');

// This test checks the providers render the screen. Persistence is the library's job (verified on the
// emulator); its throttled save timer would otherwise outlive the test and keep the Jest worker alive.
jest.mock('../src/api/queryClient', () => ({
  ...jest.requireActual('../src/api/queryClient'),
  persistOptions: {
    persister: { persistClient: jest.fn(), restoreClient: jest.fn(async () => undefined), removeClient: jest.fn() },
  },
}));

// The real client keeps unused queries for 7 days; clearing it ends those timers too.
afterEach(() => {
  queryClient.clear();
});

describe('App', () => {
  it('renders the watchlist screen inside its providers', async () => {
    jest.mocked(fetchQuote).mockImplementation(async (symbol) => ({
      symbol,
      price: 100,
      changePercent: 0,
      quoteTime: Date.now(),
    }));

    await render(<App />);

    expect(await screen.findByRole('header', { name: 'Watchlist' })).toBeOnTheScreen();
  });
});
