import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brandPink: {
          50:  '#ac1e57',
          100: '#ae8098',
          200: '#ffadd2',
          400: '#ff66b2',
          500: '#ff4da6',
          600: '#ff1a8c',
          800: '#e60073',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
