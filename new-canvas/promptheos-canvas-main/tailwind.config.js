/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        olive: {
          50: '#f7f8f4',
          100: '#eef0e8',
          200: '#dde2d2',
          300: '#c6ceb4',
          400: '#adb796',
          500: '#949f7b',
          600: '#7a8462',
          700: '#606951',
          800: '#4e5542',
          900: '#424638',
        },
      },
    },
  },
  plugins: [],
};