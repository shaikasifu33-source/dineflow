/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: '#FDF2F4',
          100: '#FCE7EB',
          200: '#F8CED7',
          300: '#F1A6B8',
          400: '#E57491',
          500: '#C94469',
          600: '#9B2B4A',
          700: '#641E35',
          800: '#51182B',
          900: '#3D1120',
        },
        saffron: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FFA45B',
          500: '#FF8738',
          600: '#EA6B1D',
          700: '#C25112',
        },
        gold: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          300: '#FCD34D',
          400: '#FFC857',
          500: '#F59E0B',
        },
        cream: {
          DEFAULT: '#FFF7EC',
          50: '#FFFBF5',
          100: '#FFF7EC',
          200: '#F8EBDA',
          300: '#EEDCC3',
        },
        charcoal: {
          DEFAULT: '#202124',
          700: '#2E3035',
          800: '#26272B',
          900: '#202124',
          950: '#141517',
        },
        fresh: {
          DEFAULT: '#36B37E',
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#36B37E',
          600: '#279667',
        },
        primary: {
          50: '#FDF2F4',
          100: '#FCE7EB',
          500: '#9B2B4A',
          600: '#641E35',
          700: '#51182B',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        'warm': '0 12px 32px -8px rgba(100, 30, 53, 0.16)',
        'glow-amber': '0 10px 30px -6px rgba(255, 135, 56, 0.35)',
        'card-soft': '0 8px 30px rgba(32, 33, 36, 0.06)',
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3.5s ease-in-out infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.75, transform: 'scale(1)' },
          '50%': { opacity: 1, transform: 'scale(1.04)' },
        },
      },
    },
  },
  plugins: [],
};
