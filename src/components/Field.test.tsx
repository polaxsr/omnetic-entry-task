import {fireEvent, render, screen} from '@testing-library/react';
import '../i18n/i18n';
import {TextArea, TextField} from './Field';

describe('TextField', () => {
  // The asterisk itself is CSS (stubbed in Jest); its absence from the accessible name, thanks to
  // `content: '* ' / ''`, was checked in Chrome's accessibility tree.
  it('is labelled and marked as required', () => {
    render(<TextField label="Username" required />);

    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('shows an error and ties it to the input', () => {
    render(<TextField label="Username" error="The field is mandatory" />);

    const input = screen.getByLabelText('Username');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('The field is mandatory');
  });

  it('shows and hides a password', () => {
    render(<TextField label="Password" type="password" defaultValue="secret" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', {name: 'Show password'}));
    expect(input).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', {name: 'Hide password'}));
    expect(input).toHaveAttribute('type', 'password');
  });
});

describe('TextArea', () => {
  it('is labelled and shows its error', () => {
    render(<TextArea label="Description" error="Too long." />);

    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription('Too long.');
  });
});
