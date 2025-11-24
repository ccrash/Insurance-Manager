/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#957fea',
          dark: '#957fea',
        },
        background: {
          DEFAULT: '#F8F9FA',
          dark: '#121212',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          dark: '#1E1E1E',
        },
        text: {
          DEFAULT: '#1A1A1A',
          secondary: '#666666',
          dark: '#FFFFFF',
          'secondary-dark': '#A0A0A0',
        },
        border: {
          DEFAULT: '#E1E4E8',
          dark: '#2C2C2C',
        },
        danger: '#DC3545',
        success: '#28A745',
        warning: '#FFC107',
      },
    },
  },
  plugins: [],
};
