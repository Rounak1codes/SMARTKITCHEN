/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Espresso Brown Brand Tokens
        brand: {
          50: '#FAF5F1',
          100: '#F0E3DA',
          200: '#E0C8B8',
          300: '#C9A38C',
          400: '#A87A5E',
          500: '#85553C', // "IQ" in wordmark, chart secondary, links on light surfaces
          600: '#5C3A28', // Primary brand action, buttons, active nav, focus rings
          700: '#4A2C1C', // Hover
          800: '#3B2216', // Active / pressed
          900: '#2A170E',
          950: '#1C0D08',
          tint: 'rgba(92,58,40,0.10)',
          ring: 'rgba(92,58,40,0.28)',
        },
        // Accent aliased directly to espresso brand palette
        accent: {
          50: '#FAF5F1',
          100: '#F0E3DA',
          200: '#E0C8B8',
          300: '#C9A38C',
          400: '#A87A5E',
          500: '#85553C',
          600: '#5C3A28',
          700: '#4A2C1C',
          800: '#3B2216',
          900: '#2A170E',
          950: '#1C0D08',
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
          'Fraunces',
          'Inter',
          'serif'
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace'
        ],
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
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
