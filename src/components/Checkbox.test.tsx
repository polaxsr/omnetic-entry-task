import {fireEvent, render, screen} from '@testing-library/react';
import {Checkbox} from './Checkbox';

describe('Checkbox', () => {
  it('is a real checkbox with a name, and reports the new value', () => {
    const onChange = jest.fn();
    render(<Checkbox checked={false} onChange={onChange} label="Complete Write the report" />);

    const box = screen.getByRole('checkbox', {name: 'Complete Write the report'});
    expect(box).not.toBeChecked();
    fireEvent.click(box);

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('shows the checked state', () => {
    render(<Checkbox checked onChange={jest.fn()} label="Done" />);
    expect(screen.getByRole('checkbox', {name: 'Done'})).toBeChecked();
  });

  it('does not open the task when clicked inside a task row', () => {
    const openRow = jest.fn();
    render(
      <div onClick={openRow}>
        <Checkbox checked={false} onChange={jest.fn()} label="Done" />
      </div>
    );

    fireEvent.click(screen.getByRole('checkbox'));

    expect(openRow).not.toHaveBeenCalled();
  });
});
