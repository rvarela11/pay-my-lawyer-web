import { alpha, type ThemeOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    brand: Brand;
  }
  interface PaletteOptions {
    brand?: Brand;
  }
}

const BRAND = {
  accent: '#2fdf4a',
  paper: '#ffffff',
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
