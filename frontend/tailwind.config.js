/** @type {import('tailwindcss').Config} */

// Forkcast design tokens: "cookies & cream". Dark chocolate-cookie cocoa for
// the brand and text, cream/vanilla for surfaces, biscuit tints for stock
// that is in date, turmeric for "soon", and coral for "use this first".

const cocoa = {
  50: '#F7F0EA',
  100: '#ECDDD0',
  200: '#D9BEA7', // biscuit: in-date stock
  300: '#BF9677',
  400: '#9C7051',
  500: '#7A5137',
  600: '#5C3B26', // primary actions, active nav, links
  700: '#4A2F1E', // hover
  800: '#382317', // pressed
  900: '#261810',
  950: '#170E09',
};

// Cream-tinted neutrals replace Tailwind's neutral, slate, stone and gray.
const cream = {
  50: '#FCF8F1',
  100: '#F5EDE0',
  200: '#EADFCD',
  300: '#D6C6AE',
  400: '#AD9A80',
  500: '#74644F', // 4.9:1 on the canvas
  600: '#5E5040',
  700: '#463B2F',
  800: '#30281F',
  900: '#221A13', // body text
  950: '#130E0A',
};

const coral = {
  50: '#FFF2EE',
  100: '#FFE0D7',
  200: '#FFC0AE',
  300: '#FA9679',
  400: '#F16C4B',
  500: '#DF4F2E',
  600: '#C13D20',
  700: '#9C311A',
  800: '#7D2917',
  900: '#642314',
  950: '#360F07',
};

const turmeric = {
  50: '#FDF6E4',
  100: '#FAEAC1',
  200: '#F4D48A',
  300: '#ECBA4F',
  400: '#E1A129',
  500: '#C98912',
  600: '#A16C0B',
  700: '#7E530C',
  800: '#644210',
  900: '#523711',
  950: '#2E1D05',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { ...cocoa, tint: 'rgba(92,59,38,0.10)', ring: 'rgba(92,59,38,0.32)' },
        accent: cocoa,
        cocoa,
        cream,
        coral,
        turmeric,
        neutral: cream,
        slate: cream,
        stone: cream,
        gray: cream,
        // "success" colours in older markup become biscuit brown: no green.
        emerald: cocoa,
        green: cocoa,
        leaf: cocoa,
        rose: coral,
        red: coral,
        orange: coral,
        amber: turmeric,
        yellow: turmeric,
        status: {
          healthy: { bg: cocoa[50], border: cocoa[200], text: cocoa[700] },
          warning: { bg: turmeric[50], border: turmeric[200], text: turmeric[700] },
          critical: { bg: coral[50], border: coral[200], text: coral[700] },
          neutral: { bg: cream[100], border: cream[200], text: cream[600] },
        },
        surface: {
          canvas: '#F4ECDF',
          card: '#FFFBF4',
          cardSubtle: cream[50],
          border: cream[200],
          borderSubtle: cream[100],
        },
        content: {
          primary: cream[900],
          secondary: cream[600],
          tertiary: cream[500],
          muted: cream[400],
        },
      },
      fontFamily: {
        sans: ['"Hanken Grotesk Variable"', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Hanken Grotesk Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        md: '6px',
        lg: '8px',
        xl: '10px',
        '2xl': '14px',
        '3xl': '18px',
      },
      boxShadow: {
        none: 'none',
        xs: '0 1px 1px 0 rgba(34,22,15,0.05)',
        sm: '0 1px 2px 0 rgba(34,22,15,0.06), 0 1px 1px 0 rgba(34,22,15,0.04)',
        card: '0 1px 2px 0 rgba(34,22,15,0.05)',
        subtle: '0 1px 2px 0 rgba(34,22,15,0.05)',
        dropdown: '0 12px 28px -8px rgba(34,22,15,0.22), 0 2px 6px -2px rgba(34,22,15,0.10)',
        elevated: '0 8px 20px -8px rgba(34,22,15,0.18)',
        modal: '0 28px 60px -16px rgba(34,22,15,0.35), 0 6px 14px -6px rgba(34,22,15,0.14)',
      },
      gridTemplateColumns: {
        14: 'repeat(14, minmax(0, 1fr))',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      transitionDuration: {
        micro: '140ms',
        component: '240ms',
        page: '380ms',
      },
    },
  },
  plugins: [],
};
