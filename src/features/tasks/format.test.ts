import {formatDate} from './format';

describe('formatDate', () => {
  it('writes the day, the month in words and the year, as the prototype does', () => {
    expect(formatDate(new Date(2026, 11, 15))).toBe('15 December 2026');
    expect(formatDate(new Date(2027, 0, 1))).toBe('1 January 2027');
  });
});
