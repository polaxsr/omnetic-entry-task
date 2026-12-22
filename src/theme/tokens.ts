// Design tokens matching the prototype (`prototype/index.html`) (colors, typography).
// Framework-free: wire them into whatever styling solution you choose.

export const colors = {
  text: {
    primary: '#001141',
    secondary: '#4D5667',
    tertiary: '#7A869A',
    white: '#FFFFFF',
    danger: '#B71C1C',
  },
  fill: {
    brand: '#0F62FE',
    brandHover: '#0043CE',
    darkBlue: '#001141',
    gray: '#F1F2F6',
    grayHover: '#E6E8EF',
    grayLightest: '#F1F2F6',
    white: '#FFFFFF',
    // Added in phase 6: values the prototype uses that the original tokens left out.
    brandSubtle: 'rgba(15, 98, 254, 0.1)',
    avatar: 'linear-gradient(135deg, #C99A6B, #7A5233)',
  },
  border: {
    brand: '#0F62FE',
    gray: '#CAD1DE',
    danger: '#E32C1E',
  },
} as const;

export const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// Everything below the original tokens was added in phase 6 from prototype/index.html, so that
// components need no literal style values (ADR-0001).

/** For task keys such as ZEN00001. */
export const fontFamilyMono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export const lineHeight = 1.5;

export const fontSizes = {
  heading: {1: '28px', 2: '24px', 3: '20px'},
  text: {base: '16px', small: '14px', tiny: '12px', key: '11px'},
} as const;

export const fontWeights = {
  heading: {1: 700, 2: 600, 3: 500},
  text: {base: 400, alternative: 500},
} as const;

export const radii = {
  button: '100px',
  card: '16px',
  menu: '8px',
  control: '6px',
  input: '4px',
  round: '50%',
} as const;

export const shadows = {
  card: '0 1px 2px rgba(0, 17, 65, 0.05)',
  menu: '0 4px 16px rgba(0, 17, 65, 0.18)',
  // Opaque, so it stands out on white, grey and brand-blue surfaces alike (WCAG 1.4.11).
  focus: '0 0 0 2px #FFFFFF, 0 0 0 4px #0F62FE',
  focusInset: 'inset 0 0 0 2px #0F62FE',
} as const;

export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  12: '48px',
  /** Vertical padding of buttons and inputs. */
  control: '10px',
} as const;

export const sizes = {
  page: '760px',
  narrowPage: '440px',
  icon: '16px',
  control: '28px',
  avatar: '24px',
  checkbox: '20px',
  logo: '28px',
  logoLarge: '32px',
  illustration: '150px',
  menuMinWidth: '150px',
  textareaMinHeight: '96px',
  skeletonLine: '12px',
} as const;

export const borders = {
  thin: '1px',
  checkbox: '1.5px',
} as const;

export const opacity = {
  disabled: 0.6,
} as const;

export const zIndex = {
  /** The Add task button pinned to the bottom of the screen on phones. */
  bottomBar: 4,
  menu: 5,
} as const;

/** Durations for motion; a reduced-motion preference turns all motion off (GlobalStyles). */
export const motion = {
  fast: '150ms',
  base: '250ms',
  /** One cycle of the loading placeholder's pulse. */
  pulse: '1.2s',
} as const;

/**
 * Not a CSS variable: media queries cannot read custom properties, so CSS Modules repeat this
 * value in `@media (max-width: 480px)`.
 */
export const breakpoints = {
  mobile: '480px',
} as const;
