/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F172A',      // sidebar / primary text
        teal: {
          DEFAULT: '#0B5E59', // brand primary (matches mobile apps)
          dark: '#08423F',
          light: '#E6F0EF',
        },
        rust: {
          DEFAULT: '#E07A3F', // brand accent (matches mobile apps)
          light: '#FCEEE3',
        },
        sand: '#F7F5F0',      // app background
        line: '#E5E1D8',      // hairline borders
        danger: '#C0392B',
      },
      fontFamily: {
        display: ['"Sora"', 'sans-serif'],
        sans: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
