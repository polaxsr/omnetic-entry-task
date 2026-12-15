import {tokenVariables, toCssVariables} from './cssVariables';

describe('toCssVariables', () => {
  it('flattens nested tokens into kebab-case custom properties', () => {
    expect(
      toCssVariables({colors: {fill: {brandHover: '#0043CE'}}, fontSizes: {heading: {1: '28px'}}})
    ).toEqual(['--colors-fill-brand-hover: #0043CE;', '--font-sizes-heading-1: 28px;']);
  });

  it('keeps numbers and top-level values', () => {
    expect(toCssVariables({fontWeights: {text: {base: 400}}, fontFamily: 'Arial'})).toEqual([
      '--font-weights-text-base: 400;',
      '--font-family: Arial;',
    ]);
  });

  it('covers the real tokens', () => {
    expect(tokenVariables).toContain('--colors-fill-brand: #0F62FE;');
    expect(tokenVariables).toContain('--radii-button: 100px;');
  });
});
