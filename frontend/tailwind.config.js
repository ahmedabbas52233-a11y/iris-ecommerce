/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF7F2',
        espresso: '#2A1F1D',
        oxblood: '#7A2E2E',
        oxbloodDark: '#5C2222',
        gold: '#B08D57',
        taupe: '#8C7B6B',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['"Work Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
