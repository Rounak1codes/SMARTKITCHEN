/** @type {import('tailwindcss').Config} */

// Forkcast design tokens. The world is a kitchen-garden seed tray:
// forest green for the brand, sage-tinted neutrals for the tray, leaf green
// for healthy stock, turmeric for "soon", and coral for "use this first".

const forest = {
  50: '#EEF5F0',
  100: '#D8E8DD',
  200: '#B4D1BE',
  300: '#86B398',
  400: '#579272',
  500: '#2F7352',
  600: '#1F5A40', // primary actions, active nav, links
  700: '#184A35', // hover
  800: '#123A2A', // pressed, headings on light
  900: '#0D2B1F',
  950: '#071A12',
};

// Sage-tinted grays replace Tailwind's neutral, slate and stone.
const tray = {
  50: '#F6F8F4',
  100: '#EDF0EA',
  200: '#DEE3DA',
  300: '#C4CCC1',
  400: '#8F9A8D',
  500: '#646F66',
  600: '#515B52',
  700: '#3C453E',
  800: '#28302A',
  900: '#17201B',
  950: '#0C120E',
};

const leaf = {
  50: '#EEF7ED',
  100: '#D8EED4',
  200: '#B3DCAC',
  300: '#84C47B',
  400: '#58A84F',
  500: '#3D8D36',
  600: '#2E7329',
  700: '#255C22',
  800: '#1E491C',
  900: '#183B17',
  950: '#0B210A',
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
        brand: { ...forest, tint: 'rgba(31,90,64,0.10)', ring: 'rgba(31,90,64,0.32)' },
        accent: forest,
        forest,
        tray,
        leaf,
        coral,
        turmeric,
        neutral: tray,
        slate: tray,
        stone: tray,
        gray: tray,
        emerald: leaf,
        green: leaf,
        rose: coral,
        red: coral,
        orange: coral,
        amber: turmeric,
        yellow: turmeric,
        status: {
          healthy: { bg: leaf[50], border: leaf[200], text: leaf[700] },
          warning: { bg: turmeric[50], border: turmeric[200], text: turmeric[700] },
          critical: { bg: coral[50], border: coral[200], text: coral[700] },
          neutral: { bg: tray[100], border: tray[200], text: tray[600] },
        },
        surface: {
          canvas: '#EEF1EA',
          card: '#FBFCF9',
          cardSubtle: tray[50],
          border: tray[200],
          borderSubtle: tray[100],
        },
        content: {
          primary: tray[900],
          secondary: tray[600],
          tertiary: tray[500],
          muted: tray[400],
        },
      },
      fontFamily: {
        sans: ['"Hanken Grotesk Variable"', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Hanken Grotesk Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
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
        xs: '0 1px 1px 0 rgba(18,32,26,0.05)',
        sm: '0 1px 2px 0 rgba(18,32,26,0.06), 0 1px 1px 0 rgba(18,32,26,0.04)',
        card: '0 1px 2px 0 rgba(18,32,26,0.05)',
        subtle: '0 1px 2px 0 rgba(18,32,26,0.05)',
        dropdown: '0 12px 28px -8px rgba(18,32,26,0.22), 0 2px 6px -2px rgba(18,32,26,0.10)',
        elevated: '0 8px 20px -8px rgba(18,32,26,0.18)',
        modal: '0 28px 60px -16px rgba(13,43,31,0.35), 0 6px 14px -6px rgba(13,43,31,0.14)',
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
