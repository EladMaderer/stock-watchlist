import { render, screen } from '@testing-library/react-native';

import { ConnectionBanner } from '../../src/components/ConnectionBanner';
import { ConnectionStatus } from '../../src/constants/Enums';

const NOW = Date.UTC(2026, 11, 1, 15, 0);

describe('ConnectionBanner', () => {
  it('shows nothing while online', async () => {
    await render(<ConnectionBanner status={ConnectionStatus.Online} lastUpdatedAt={NOW} now={NOW} />);

    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('says offline and how old the shown prices are', async () => {
    await render(
      <ConnectionBanner status={ConnectionStatus.Offline} lastUpdatedAt={Date.UTC(2026, 11, 1, 14, 32)} now={NOW} />,
    );

    expect(screen.getByRole('alert')).toBeOnTheScreen();
    expect(screen.getByText('Offline')).toBeOnTheScreen();
    expect(screen.getByText('Showing prices from 14:32:00. Reconnecting...')).toBeOnTheScreen();
  });

  it('says offline without a time when no prices were ever loaded', async () => {
    await render(<ConnectionBanner status={ConnectionStatus.Offline} lastUpdatedAt={null} now={NOW} />);

    expect(screen.getByText('Reconnecting...')).toBeOnTheScreen();
  });

  it('shows API trouble differently from offline', async () => {
    await render(<ConnectionBanner status={ConnectionStatus.ApiFailing} lastUpdatedAt={NOW} now={NOW} />);

    expect(screen.getByText('Delayed')).toBeOnTheScreen();
    expect(screen.getByText('Prices delayed. Retrying...')).toBeOnTheScreen();
    expect(screen.queryByText('Offline')).not.toBeOnTheScreen();
  });
});
