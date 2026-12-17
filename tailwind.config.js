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
        canvas: '#F8F4F3',
        surface: '#FFFFFF',
        hairline: '#E6E1DC',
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
