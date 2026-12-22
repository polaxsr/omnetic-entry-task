import {
  borders,
  colors,
  fontFamily,
  fontFamilyMono,
  fontSizes,
  fontWeights,
  lineHeight,
  motion,
  opacity,
  radii,
  shadows,
  sizes,
  spacing,
  zIndex,
} from './tokens';

type TokenTree = {readonly [key: string]: string | number | TokenTree};

const kebab = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/**
 * Flattens design tokens into CSS custom property declarations, so `tokens.ts` stays the only
 * source of style values (ADR-0001): `{colors: {fill: {brandHover: '#0043CE'}}}` becomes
 * `--colors-fill-brand-hover: #0043CE;`. CSS Modules then use `var(--colors-fill-brand-hover)`.
 */
export function toCssVariables(tokens: TokenTree, prefix = '-'): string[] {
  return Object.entries(tokens).flatMap(([key, value]) => {
    const name = `${prefix}-${kebab(key)}`;
    return typeof value === 'object' ? toCssVariables(value, name) : [`${name}: ${value};`];
  });
}

/** Every token, as the body of a `:root` rule. */
export const tokenVariables = toCssVariables({
  colors,
  fontFamily,
  fontFamilyMono,
  fontSizes,
  fontWeights,
  lineHeight,
  motion,
  opacity,
  radii,
  shadows,
  sizes,
  spacing,
  borders,
  zIndex,
});
