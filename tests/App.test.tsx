import { render, screen } from '@testing-library/react-native';

import { App } from '../App';

// Slice 0 smoke test: proves jest-expo and RNTL render our components.
// Replaced by the WatchlistScreen test in slice 6.
describe('App spike', () => {
  it('shows the hardcoded row', async () => {
    await render(<App />);

    expect(screen.getByText('AAPL')).toBeOnTheScreen();
    expect(screen.getByText('123.45')).toBeOnTheScreen();
    expect(screen.getByText('▲ +1.23%')).toBeOnTheScreen();
  });
});
