import type { CSSProperties } from 'react';
import { alpha, type ThemeOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    brand: Brand;
  }
  interface PaletteOptions {
    brand?: Brand;
  }
}

// Lets an element set the --accent and --on-accent its CSS Module reads, without a cast.
declare module 'react' {
  interface CSSProperties {
    '--accent'?: string;
    '--on-accent'?: string;
  }
}

// The product color names to pick from (PRODUCT_ACCENTS.orange), so no file spells one out.
export const PRODUCT_ACCENTS = {
  blue: 'blue',
  orange: 'orange',
  pink: 'pink',
  violet: 'violet',
  yellow: 'yellow',
} as const;
export type ProductAccent =
  (typeof PRODUCT_ACCENTS)[keyof typeof PRODUCT_ACCENTS];

// Each product's color: its Home row's fill on hover and its line on Products.
// satisfies makes sure every name has a color.
const PRODUCT_ACCENT_COLORS = {
  [PRODUCT_ACCENTS.blue]: '#3358ff',
  [PRODUCT_ACCENTS.orange]: '#ff6a00',
  [PRODUCT_ACCENTS.pink]: '#ff4bac',
  [PRODUCT_ACCENTS.violet]: '#a97bff',
  [PRODUCT_ACCENTS.yellow]: '#ffd230',
} satisfies Record<ProductAccent, string>;

const BRAND = {
  accent: '#2fdf4a',
  paper: '#ffffff',
  ...PRODUCT_ACCENT_COLORS,
};
type Brand = typeof BRAND;

const INK = '#0e160f';

export const PALETTE = {
  background: { default: '#f5f7f4', paper: BRAND.paper },
  brand: BRAND,
  primary: { contrastText: '#fff', main: INK },
  secondary: { contrastText: INK, main: BRAND.accent },
  // Secondary text (labels, step counts, fine print, unfocused field labels) is ink at 70%: about 8:1 on
  // the background and paper, well above AA, but a step back from the values it sits beside.
  text: { primary: INK, secondary: alpha(INK, 0.7) },
} satisfies ThemeOptions['palette'];

// Sets --accent to a product's color and --on-accent to the text color that passes AA on it, read from the theme's CSS
// variables. Ink passes on every color but the blue (3.5:1), which takes white.
export const productAccentStyle = (accent: ProductAccent): CSSProperties => ({
  '--accent': `var(--mui-palette-brand-${accent})`,
  '--on-accent':
    accent === PRODUCT_ACCENTS.blue
      ? 'var(--mui-palette-primary-contrastText)'
      : 'var(--mui-palette-primary-main)',
});
