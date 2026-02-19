/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/**/*.html'],
  theme: {
    extend: {
      colors: {
        bg: '#0f0f0f',
        surface: '#1a1a1a',
        surface2: '#222222',
        border: '#2a2a2a',
        accent: '#c8a96e',
        'text-primary': '#f0ece4',
        'text-secondary': '#8a8480',
        'text-muted': '#4a4744',
        'badge-video': '#e05c5c',
        'badge-article': '#5c9ee0',
      },
      fontFamily: {
        heading: ['"DM Serif Display"', 'serif'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      maxWidth: {
        reader: '680px',
      },
    },
  },
  plugins: [],
};
