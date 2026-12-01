import { fireEvent, render, screen } from '@testing-library/react-native';

import { StockRow } from '../../src/components/StockRow';
import { QuoteErrorReason, QuoteStatus } from '../../src/constants/Enums';
import { QuoteState } from '../../src/types/types';

const NOW = Date.UTC(2026, 11, 1, 15, 0);
const quote = { symbol: 'AAPL', price: 1234.5, changePercent: 1.2662, quoteTime: Date.UTC(2026, 11, 1, 14, 30) };

const renderRow = (state: QuoteState, onRemove = jest.fn()) =>
  render(<StockRow symbol="AAPL" state={state} now={NOW} onRemove={onRemove} />);

describe('StockRow', () => {
  it('shows the symbol, price, change and quote time', async () => {
    await renderRow({ status: QuoteStatus.Success, quote, isStale: false });

    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.getByText('1,234.50')).toBeOnTheScreen();
    expect(screen.getByText('▲ +1.27%')).toBeOnTheScreen();
    expect(screen.getByText('as of 14:30:00')).toBeOnTheScreen();
    expect(screen.queryByText('Stale')).not.toBeOnTheScreen();
  });

  it('describes the change in words for screen readers, not only by color or arrow', async () => {
    await renderRow({ status: QuoteStatus.Success, quote: { ...quote, changePercent: -0.5 }, isStale: false });

    expect(screen.getByLabelText('down 0.50%')).toBeOnTheScreen();
  });

  it('marks a stale quote but keeps its values', async () => {
    await renderRow({ status: QuoteStatus.Success, quote, isStale: true });

    expect(screen.getByText('Stale')).toBeOnTheScreen();
    expect(screen.getByText('1,234.50')).toBeOnTheScreen();
  });

  it('shows a loading placeholder', async () => {
    await renderRow({ status: QuoteStatus.Loading });

    expect(screen.getByText('Loading...')).toBeOnTheScreen();
  });

  it.each([
    [QuoteErrorReason.NotFound, 'Not found'],
    [QuoteErrorReason.NotAvailable, 'Not on the free plan'],
    [QuoteErrorReason.Server, 'Unavailable'],
    [QuoteErrorReason.Network, 'Unavailable'],
  ])('shows %p as %p', async (reason, message) => {
    await renderRow({ status: QuoteStatus.Error, reason });

    expect(screen.getByText(message)).toBeOnTheScreen();
  });

  it('removes the row by its symbol', async () => {
    const onRemove = jest.fn();

    await renderRow({ status: QuoteStatus.Loading }, onRemove);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove AAPL' }));

    expect(onRemove).toHaveBeenCalledWith('AAPL');
  });
});
