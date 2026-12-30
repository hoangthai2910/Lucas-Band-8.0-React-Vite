/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
      },
      colors: {
        oxford: {
          50: '#EFF4FF',
          100: '#DBE6FE',
          200: '#BFD3FE',
          600: '#2547A8',
          700: '#1E3A8A',
          800: '#172E6E',
          900: '#112254'
        }
      }
    }
  },
  plugins: []
};
