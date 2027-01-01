/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReferenceSelector from '../src/components/ReferenceSelector';
import { getBibleList } from '../src/common/ReferenceUtils';

const options = getBibleList();

function getSelector(props = {}) {
  return (
    <ReferenceSelector
      id="bible"
      options={options}
      initial="mat"
      matchName={true}
      onChange={async () => true}
      {...props}
    />
  );
}

describe('testing ReferenceSelector drop down', () => {
  test.each([
    ['default width', undefined],
    ['custom width', 'max-content'],
  ])('open drop down should not be remounted when parent re-renders - %s', async (_, usePopperWidth) => {
    const user = userEvent.setup();
    const { rerender } = render(getSelector({ usePopperWidth }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const listbox = screen.getByRole('listbox');
    listbox.scrollTop = 50;

    rerender(getSelector({ usePopperWidth }));

    expect(screen.getByRole('listbox')).toBe(listbox); // same DOM node, not a redrawn copy
    expect(listbox.scrollTop).toBe(50);
  });

  test('usePopperWidth should be applied to drop down', async () => {
    const user = userEvent.setup();
    render(getSelector({ usePopperWidth: '300px' }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('presentation').style.width).toBe('300px');
  });
});
