import { render, screen } from '@testing-library/react-native';

import { App } from '../App';
import { fetchQuote } from '../src/api/fetchQuote';

jest.mock('../src/api/fetchQuote');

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
