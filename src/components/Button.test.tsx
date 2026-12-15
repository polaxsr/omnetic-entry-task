import {fireEvent, render, screen} from '@testing-library/react';
import {Button} from './Button';

describe('Button', () => {
  it('does not submit forms unless asked to', () => {
    render(<Button>Cancel</Button>);
    expect(screen.getByRole('button', {name: 'Cancel'})).toHaveAttribute('type', 'button');
  });

  it('ignores clicks while a request runs, but keeps keyboard focus', () => {
    const onClick = jest.fn();
    render(
      <Button busy onClick={onClick}>
        Log in
      </Button>
    );
    const button = screen.getByRole('button', {name: 'Log in'});
    button.focus();

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).not.toBeDisabled(); // a disabled button would drop focus to the page
    expect(button).toHaveFocus();
  });

  it('does not submit its form while busy', () => {
    const onSubmit = jest.fn((event: {preventDefault: () => void}) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" busy>
          Log in
        </Button>
      </form>
    );

    fireEvent.click(screen.getByRole('button', {name: 'Log in'}));

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
