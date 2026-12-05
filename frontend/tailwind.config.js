/**
 * Design tokens. The rationale lives at the top of src/index.css.
 * The theme replaces Tailwind's defaults (not `extend`) so that only these
 * values exist: one spacing scale, one type scale, one radius scale, and a
 * restrained palette with a single accent.
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      // Neutrals, tinted a few degrees toward the accent hue.
      ink: {
        50: '#f6f8f8',
        100: '#eef1f1',
        200: '#dfe4e4',
        300: '#c6cecd',
        400: '#9aa5a4',
        500: '#6d7978',
        600: '#525d5c',
        700: '#3d4746',
        800: '#283130',
        900: '#171e1e',
        950: '#0e1414',
      },
      // The one accent: primary actions, focus, the selected nav item, key data.
      accent: {
        50: '#eef7f6',
        100: '#d5ecea',
        200: '#aad8d4',
        300: '#74bcb6',
        400: '#3f9b95',
        500: '#1f7f7a',
        600: '#146a66',
        700: '#105653',
        800: '#0d4442',
        900: '#0a3332',
      },
      // Semantic colors map to what the gateway did to a request.
      danger: { 50: '#fdf1f0', 200: '#f3c9c5', 600: '#b8322a', 700: '#962620', 800: '#74201b' },
      warning: { 50: '#fdf6e7', 200: '#f1dba7', 600: '#c98d14', 700: '#9a6a0c', 800: '#7a5208' },
      notice: { 50: '#eef2f9', 200: '#c8d4ea', 600: '#40669f', 700: '#335285', 800: '#2b4672' },
    },
    spacing: {
      0: '0',
      px: '1px',
      1: '4px',
      2: '8px',
      3: '12px',
      4: '16px',
      6: '24px',
      8: '32px',
      12: '48px',
      16: '64px',
      24: '96px',
      32: '128px',
    },
    fontFamily: {
      sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
    },
    fontSize: {
      xs: ['12px', { lineHeight: '16px' }],
      sm: ['14px', { lineHeight: '20px' }],
      base: ['16px', { lineHeight: '24px' }],
      lg: ['18px', { lineHeight: '28px' }],
      xl: ['20px', { lineHeight: '28px' }],
      '2xl': ['24px', { lineHeight: '30px' }],
      '3xl': ['30px', { lineHeight: '36px' }],
      '4xl': ['36px', { lineHeight: '40px' }],
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
    },
    borderRadius: {
      none: '0',
      sm: '4px',
      DEFAULT: '6px',
      lg: '8px',
      full: '9999px',
    },
    boxShadow: {
      none: 'none',
      sm: '0 1px 2px rgb(14 20 20 / 0.06)',
      DEFAULT: '0 1px 3px rgb(14 20 20 / 0.08), 0 1px 2px rgb(14 20 20 / 0.04)',
      lg: '0 12px 32px rgb(14 20 20 / 0.16), 0 2px 6px rgb(14 20 20 / 0.06)',
    },
    extend: {
      width: { sidebar: '232px' },
      height: { control: '40px' },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
      maxWidth: { prose: '68ch', page: '1200px', drawer: '720px' },
      transitionDuration: { DEFAULT: '150ms' },
    },
  },
  plugins: [],
};
