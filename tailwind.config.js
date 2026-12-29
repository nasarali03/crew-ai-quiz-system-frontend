/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2F4F7',
        ink: '#1B2340',
        muted: '#565E77',
        line: '#D8DCE6',
        mark: '#FFD54A',
        pass: { DEFAULT: '#17704A', soft: '#E3F3EB' },
        fail: { DEFAULT: '#B3261E', soft: '#FBE9E7' },
        wait: { DEFAULT: '#7A5200', soft: '#FFF2CC' },
        primary: {
          50: '#EEF0FC', 100: '#DDE1F9', 200: '#BCC3F2', 300: '#929DE8', 400: '#6674D9',
          500: '#4556CE', 600: '#2F45C5', 700: '#2637A0', 800: '#202E7E', 900: '#1B2660',
        },
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
