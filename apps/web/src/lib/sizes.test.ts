import { describe, expect, it } from 'vitest';
import { sizeLabel, sortSizes } from './sizes';

describe('sortSizes', () => {
  it('orders apparel sizes logically rather than alphabetically', () => {
    const sorted = sortSizes(['L', 'M', 'S', 'XL', 'XS'], (s) => s);
    expect(sorted).toEqual(['XS', 'S', 'M', 'L', 'XL']);
  });

  it('places numeric sizes after letter sizes, in numeric order', () => {
    expect(sortSizes(['42', 'M', '38', 'S'], (s) => s)).toEqual(['S', 'M', '38', '42']);
  });

  it('labels ONESIZE readably', () => {
    expect(sizeLabel('ONESIZE')).toBe('One size');
    expect(sizeLabel('M')).toBe('M');
  });
});
