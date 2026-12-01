import { fireEvent, render, screen } from '@testing-library/react-native';

import { AddSymbolForm } from '../../src/components/AddSymbolForm';
import { AddSymbolError, QuoteErrorReason } from '../../src/constants/Enums';
import { AddFailure, AddSymbolForm as AddSymbolFormState } from '../../src/types/types';

const makeForm = (overrides: Partial<AddSymbolFormState> = {}): AddSymbolFormState => ({
  submit: jest.fn().mockResolvedValue(true),
  isChecking: false,
  error: null,
  clearError: jest.fn(),
  ...overrides,
});

const input = () => screen.getByLabelText('Stock symbol');
const addButton = () => screen.getByRole('button', { name: 'Add' });

describe('AddSymbolForm', () => {
  it('submits what was typed and clears the field once added', async () => {
    const form = makeForm();

    await render(<AddSymbolForm form={form} isOffline={false} />);
    await fireEvent.changeText(input(), 'meta');
    await fireEvent.press(addButton());

    expect(form.submit).toHaveBeenCalledWith('meta');
    expect(input()).toHaveDisplayValue('');
  });

  it('keeps the text when the add fails, so it can be corrected', async () => {
    const form = makeForm({ submit: jest.fn().mockResolvedValue(false) });

    await render(<AddSymbolForm form={form} isOffline={false} />);
    await fireEvent.changeText(input(), 'ZZZZ');
    await fireEvent.press(addButton());

    expect(input()).toHaveDisplayValue('ZZZZ');
  });

  it('disables Add while the field is empty or only spaces', async () => {
    const form = makeForm();

    await render(<AddSymbolForm form={form} isOffline={false} />);

    expect(addButton()).toBeDisabled();

    await fireEvent.changeText(input(), '   ');

    expect(addButton()).toBeDisabled();
  });

  it('disables Add offline and says why', async () => {
    await render(<AddSymbolForm form={makeForm()} isOffline />);
    await fireEvent.changeText(input(), 'META');

    expect(addButton()).toBeDisabled();
    expect(screen.getByText('Connect to the internet to add stocks.')).toBeOnTheScreen();
  });

  it('shows a busy, disabled button while checking', async () => {
    await render(<AddSymbolForm form={makeForm({ isChecking: true })} isOffline={false} />);

    expect(screen.getByRole('button', { name: 'Checking symbol' })).toBeDisabled();
  });

  it.each<[AddFailure, string]>([
    [AddSymbolError.Invalid, 'Use 1 to 5 letters, like META.'],
    [AddSymbolError.Duplicate, 'That stock is already in your list.'],
    [AddSymbolError.ListFull, "This demo tracks up to 8 stocks to stay within the free data plan's limits. Remove one to add another."],
    [QuoteErrorReason.NotFound, 'No stock found with that symbol.'],
    [QuoteErrorReason.NotAvailable, "That stock isn't available on the free data plan."],
    [QuoteErrorReason.RateLimited, 'Too many requests right now. Try again in a minute.'],
    [QuoteErrorReason.Network, "Couldn't check that symbol. Try again."],
  ])('explains %p', async (error, message) => {
    await render(<AddSymbolForm form={makeForm({ error })} isOffline={false} />);

    expect(screen.getByText(message)).toBeOnTheScreen();
  });

  it('clears the error as soon as the user types', async () => {
    const form = makeForm({ error: AddSymbolError.Duplicate });

    await render(<AddSymbolForm form={form} isOffline={false} />);
    await fireEvent.changeText(input(), 'M');

    expect(form.clearError).toHaveBeenCalled();
  });
});
