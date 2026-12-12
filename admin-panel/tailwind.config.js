/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Quicksand', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'xs': ['14px', { lineHeight: '20px' }],
        'sm': ['16px', { lineHeight: '22px' }],
        'base': ['18px', { lineHeight: '26px' }],
        'lg': ['20px', { lineHeight: '28px' }],
        'xl': ['22px', { lineHeight: '30px' }],
        '2xl': ['26px', { lineHeight: '34px' }],
        '3xl': ['32px', { lineHeight: '38px' }],
        '4xl': ['38px', { lineHeight: '42px' }],
        '5xl': ['50px', { lineHeight: '1' }],
      },
      colors: {
        gold: {
          400: '#E5C07B',
          500: '#D4AF37',
          600: '#C5A059',
          700: '#997D33',
        },
        luxury: {
          950: '#0B0C10',
          900: '#111318',
          850: '#181A20',
          800: '#1F232B',
          700: '#2C313D',
        }
      }
    },
  },
  plugins: [],
}
