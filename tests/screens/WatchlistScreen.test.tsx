import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { fetchQuote } from '../../src/api/fetchQuote';
import { WatchlistScreen } from '../../src/screens/WatchlistScreen';

jest.mock('../../src/api/fetchQuote');

const fetchQuoteMock = jest.mocked(fetchQuote);

const PRICES: Record<string, number> = {
  AAPL: 354,
  MSFT: 487.2,
  NVDA: 152.55,
  AMZN: 258.74,
  GOOGL: 295.16,
  TSLA: 413.73,
  META: 600.5,
};

let client: QueryClient;

const renderScreen = async () => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

  await render(
    <QueryClientProvider client={client}>
      <WatchlistScreen />
    </QueryClientProvider>,
  );
};

beforeEach(async () => {
  await AsyncStorage.clear();
  fetchQuoteMock.mockImplementation(async (symbol) => ({
    symbol,
    price: PRICES[symbol],
    changePercent: 1.25,
    quoteTime: Date.now(),
  }));
});

afterEach(() => {
  client.clear();
  onlineManager.setOnline(true);
  fetchQuoteMock.mockReset();
});

describe('WatchlistScreen', () => {
  it('shows the six default stocks with their prices', async () => {
    await renderScreen();

    expect(await screen.findByText('$354.00')).toBeOnTheScreen();

    for (const symbol of ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'TSLA']) {
      expect(screen.getByText(symbol)).toBeOnTheScreen();
    }

    expect(await screen.findByText('$413.73')).toBeOnTheScreen();
    expect(screen.getAllByText('▲ +1.25%')).toHaveLength(6);
  });

  it('adds a stock after checking it with the API', async () => {
    await renderScreen();
    await screen.findByText('$354.00');

    await fireEvent.changeText(screen.getByLabelText('Stock symbol'), 'meta');
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('META')).toBeOnTheScreen();
    expect(await screen.findByText('$600.50')).toBeOnTheScreen();
    expect(screen.getByLabelText('Stock symbol')).toHaveDisplayValue('');
  });

  it('rejects a duplicate without calling the API again', async () => {
    await renderScreen();
    await screen.findByText('$354.00');

    const callsBefore = fetchQuoteMock.mock.calls.length;

    await fireEvent.changeText(screen.getByLabelText('Stock symbol'), 'AAPL');
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('That stock is already in your list.')).toBeOnTheScreen();
    expect(fetchQuoteMock.mock.calls.length).toBe(callsBefore);
  });

  it('removes a stock', async () => {
    await renderScreen();
    await screen.findByText('$354.00');

    await fireEvent.press(screen.getByRole('button', { name: 'Remove AAPL' }));

    expect(screen.queryByText('AAPL')).not.toBeOnTheScreen();
    expect(screen.getByText('MSFT')).toBeOnTheScreen();
  });

  it('shows the offline banner, keeps the prices and disables Add', async () => {
    await renderScreen();
    await screen.findByText('$354.00');

    await act(() => onlineManager.setOnline(false));

    expect(screen.getByRole('alert')).toBeOnTheScreen();
    expect(screen.getByText(/^Showing prices from \d{2}:\d{2}:\d{2}\. Reconnecting\.\.\.$/)).toBeOnTheScreen();
    expect(screen.getByText('$354.00')).toBeOnTheScreen();
    expect(screen.getByText('Connect to the internet to add stocks.')).toBeOnTheScreen();
  });

  it('shows the empty state when the saved list is empty', async () => {
    await AsyncStorage.setItem('watchlist:v1', '[]');

    await renderScreen();

    expect(await screen.findByText('Your watchlist is empty')).toBeOnTheScreen();
  });
});
