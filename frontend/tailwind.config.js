/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['DM Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        civic: {
          navy: '#17324D',
          'navy-hover': '#1E4062',
          teal: '#287C78',
          'teal-hover': '#216864',
          bg: '#F7F7F2',
          card: '#FFFFFF',
          amber: '#D9A441',
          text: '#263238',
          muted: '#687780',
          border: '#E2E7E5',
          success: '#34785B',
          error: '#B94B4B',
        },
        navy: {
          950: '#0D1B2A',
          900: '#17324D',
          800: '#1E4062',
          700: '#27517A',
        },
        royal: {
          500: '#287C78',
          600: '#17324D',
          700: '#11263B',
        },
        cyber: {
          400: '#287C78',
          500: '#287C78',
          600: '#17324D',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(23, 50, 77, 0.06), 0 1px 2px rgba(23, 50, 77, 0.04)',
        elevated: '0 10px 25px -5px rgba(23, 50, 77, 0.08), 0 4px 10px -2px rgba(23, 50, 77, 0.04)',
        glow: '0 4px 14px rgba(23, 50, 77, 0.1)',
        'glow-strong': '0 10px 25px rgba(23, 50, 77, 0.14)',
        glass: '0 4px 16px rgba(23, 50, 77, 0.06)',
      },
    },
  },
  plugins: [],
};
