import {render, screen} from '@testing-library/react';
import {Button} from './Button';

describe('Button', () => {
  it('does not submit forms unless asked to', () => {
    render(<Button>Cancel</Button>);
    expect(screen.getByRole('button', {name: 'Cancel'})).toHaveAttribute('type', 'button');
  });

  it('is disabled and busy while a request runs', () => {
    render(<Button busy>Log in</Button>);
    const button = screen.getByRole('button', {name: 'Log in'});
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
