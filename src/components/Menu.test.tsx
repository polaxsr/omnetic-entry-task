import {fireEvent, render, screen} from '@testing-library/react';
import {Menu} from './Menu';

function renderMenu() {
  const complete = jest.fn();
  const remove = jest.fn();
  const openRow = jest.fn();
  render(
    <div onClick={openRow}>
      <Menu
        label="Actions for ZEN00001"
        items={[
          {label: 'Complete', onSelect: complete},
          {label: 'Edit', onSelect: jest.fn()},
          {label: 'Delete', onSelect: remove, tone: 'danger'},
        ]}
      />
      <button type="button">Elsewhere</button>
    </div>
  );
  return {
    complete,
    remove,
    openRow,
    trigger: screen.getByRole('button', {name: 'Actions for ZEN00001'}),
  };
}

const item = (name: string) => screen.getByRole('menuitem', {name});

describe('Menu', () => {
  it('opens on click with focus on the first action', () => {
    const {trigger} = renderMenu();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', screen.getByRole('menu').id);
    expect(item('Complete')).toHaveFocus();
  });

  it('moves between actions with the arrow keys, Home and End, wrapping around', () => {
    const {trigger} = renderMenu();
    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');

    fireEvent.keyDown(menu, {key: 'ArrowDown'});
    expect(item('Edit')).toHaveFocus();
    fireEvent.keyDown(menu, {key: 'End'});
    expect(item('Delete')).toHaveFocus();
    fireEvent.keyDown(menu, {key: 'ArrowDown'});
    expect(item('Complete')).toHaveFocus();
    fireEvent.keyDown(menu, {key: 'ArrowUp'});
    expect(item('Delete')).toHaveFocus();
    fireEvent.keyDown(menu, {key: 'Home'});
    expect(item('Complete')).toHaveFocus();
  });

  it('closes on Escape and gives focus back to its button', () => {
    const {trigger} = renderMenu();
    fireEvent.click(trigger);

    fireEvent.keyDown(screen.getByRole('menu'), {key: 'Escape'});

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on a click anywhere else', () => {
    const {trigger} = renderMenu();
    fireEvent.click(trigger);

    fireEvent.pointerDown(screen.getByRole('button', {name: 'Elsewhere'}));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('runs the chosen action once and closes', () => {
    const {trigger, remove, complete} = renderMenu();
    fireEvent.click(trigger);

    fireEvent.click(item('Delete'));

    expect(remove).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('never passes the keys it handles to the row around it', () => {
    const rowKey = jest.fn();
    render(
      <div onKeyDown={rowKey}>
        <Menu label="Actions" items={[{label: 'Complete', onSelect: jest.fn()}]} />
      </div>
    );
    const trigger = screen.getByRole('button', {name: 'Actions'});

    fireEvent.keyDown(trigger, {key: 'Enter'});
    fireEvent.keyDown(trigger, {key: ' '});
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('menu'), {key: 'ArrowDown'});
    fireEvent.keyDown(screen.getByRole('menu'), {key: 'Escape'});

    expect(rowKey).not.toHaveBeenCalled();
  });

  it('never passes its clicks to the row around it, which would open the task', () => {
    const {trigger, openRow} = renderMenu();

    fireEvent.click(trigger);
    fireEvent.click(item('Complete'));

    expect(openRow).not.toHaveBeenCalled();
  });
});
