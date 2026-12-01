import { fireEvent, render, screen } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { StockRow } from '../../src/components/StockRow.android';
import { QuoteStatus } from '../../src/constants/Enums';

// The test covers our row, not the gesture library: the swipeable just renders its children.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => children,
}));

const NOW = Date.UTC(2026, 11, 1, 15, 0);
const quote = { symbol: 'AAPL', price: 354, changePercent: -1.2662, quoteTime: Date.UTC(2026, 11, 1, 14, 30) };

describe('StockRow on Android', () => {
  it('shows the row content inside the swipeable', async () => {
    await render(
      <StockRow
        symbol="AAPL"
        state={{ status: QuoteStatus.Success, quote, isStale: false }}
        now={NOW}
        onRemove={jest.fn()}
      />,
    );

    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.getByText('$354.00')).toBeOnTheScreen();
  });

  it('offers remove as an accessibility action, since a swipe is not accessible', async () => {
    const onRemove = jest.fn();

    await render(<StockRow symbol="AAPL" state={{ status: QuoteStatus.Loading }} now={NOW} onRemove={onRemove} />);

    const row = screen.getByText('AAPL').parent?.parent?.parent?.parent;

    expect(row?.props.accessibilityActions).toEqual([{ name: 'remove', label: 'Remove AAPL' }]);

    if (row) {
      await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'remove' } });
    }

    expect(onRemove).toHaveBeenCalledWith('AAPL');
  });
});
