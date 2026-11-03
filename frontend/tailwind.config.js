/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Refined single brand accent (Linear / Stripe style deep blue)
        accent: {
          50: '#F0F5FE',
          100: '#E1EBFC',
          200: '#C7DAF9',
          300: '#9EBEF5',
          400: '#6E9AEE',
          500: '#2F5BEA', // Primary brand action
          600: '#2448D8',
          700: '#1D37BA',
          800: '#1A2E96',
          900: '#192A77',
          950: '#101B49',
        },
        // Strict functional status tokens (WCAG AA compliant against light backgrounds)
        status: {
          healthy: {
            bg: '#F0FDF4',
            border: '#DCFCE7',
            text: '#166534',
          },
          warning: {
            bg: '#FFFBEB',
            border: '#FEF3C7',
            text: '#92400E',
          },
          critical: {
            bg: '#FEF2F2',
            border: '#FEE2E2',
            text: '#991B1B',
          },
          neutral: {
            bg: '#F8F9FA',
            border: '#E5E7EB',
            text: '#4B5563',
          },
        },
        // Light-only commercial surfaces
        surface: {
          canvas: '#F8F9FA',
          card: '#FFFFFF',
          cardSubtle: '#F9FAFB',
          border: '#E8E8E4',
          borderSubtle: '#F1F1EF',
        },
        // Text hierarchy tokens
        content: {
          primary: '#111827',
          secondary: '#5B6472',
          tertiary: '#8A92A0',
          muted: '#9CA3AF',
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ],
        display: [
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif'
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'monospace'
        ],
      },
      borderRadius: {
        'sm': '6px',
        'md': '8px',   // Controls, buttons, inputs (8px)
        'lg': '10px',
        'xl': '12px',  // Cards, panels, tables (12px)
        '2xl': '16px', // Modals, dialogs, drawers (16px)
        '3xl': '16px',
      },
      boxShadow: {
        'none': 'none',
        'xs': '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        'sm': '0 1px 3px 0 rgba(16, 24, 40, 0.06)',
        'card': '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        'dropdown': '0 4px 12px -2px rgba(16, 24, 40, 0.08), 0 2px 4px -2px rgba(16, 24, 40, 0.04)',
        'modal': '0 12px 24px -4px rgba(16, 24, 40, 0.12), 0 4px 8px -2px rgba(16, 24, 40, 0.06)',
        'subtle': '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        'elevated': '0 4px 12px -2px rgba(16, 24, 40, 0.08)',
      }
    },
  },
  plugins: [],
}
