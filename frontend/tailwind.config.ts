import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#635BFF',
          hover: '#5249F5',
          soft: '#EEF2FF',
        },
        navy: '#111827',
        indigo: {
          DEFAULT: '#635BFF',
          50: '#EEF2FF',
          100: '#E0E7FF',
          500: '#635BFF',
          600: '#5249F5',
          700: '#4338CA',
        },
        emerald: {
          DEFAULT: '#16A34A',
          50: '#F0FDF4',
          500: '#16A34A',
          600: '#15803D',
        },
        surface: {
          light: '#F8FAFC',
          dark: '#0B1120',
          cardDark: '#172033',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
      },
    },
  },
  plugins: [animate],
};

export default config;
