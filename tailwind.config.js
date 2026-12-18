/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './composables/**/*.{js,ts}',
    './utils/**/*.{js,ts}',
    './app.vue'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        hairline: 'var(--color-border)',
        ink: {
          DEFAULT: 'var(--color-ink)',
          muted: 'var(--color-muted)'
        },
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          soft: '#EDF5F6'
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)'
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          soft: 'var(--color-accent-soft)'
        },
        status: {
          positive: '#047857',
          'positive-bg': '#ECFDF5',
          'positive-border': '#A7F3D0',
          pending: '#B45309',
          'pending-bg': '#FFFBEB',
          'pending-border': '#FDE68A',
          negative: '#BE123C',
          'negative-bg': '#FFF1F2',
          'negative-border': '#FECDD3'
        },
        navy: {
          50: '#F0F4F9',
          100: '#DCE5F1',
          200: '#BDCFE4',
          300: '#92B1D3',
          400: '#6790C0',
          500: '#4874A8',
          600: '#345B8B',
          700: '#2A466E',
          800: '#23395A',
          900: '#1B2C45',
          950: '#0E1724'
        }
      }
    }
  },
  plugins: []
}
