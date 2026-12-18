/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
        script: ['Pacifico', 'cursive'],
      },
      colors: {
        glass: {
          canvas: '#F6F8FC',
          accent: '#FF7A2F',
        },
        neu: {
          canvas: '#EBF0F7',
          highlight: '#FFFFFF',
          shadow: '#CFD8E5',
          accent: '#3B82F6',
        },
        cal: {
          canvas: '#0F1115',
          panel: '#181B22',
          border: '#252A34',
        },
        minimal: {
          canvas: '#F2F2EA',
          border: '#DEDED3',
          accent: '#FF6B2C',
        },
      },
      boxShadow: {
        neu: '-8px -8px 16px #FFFFFF, 8px 8px 16px #CFD8E5',
        'neu-sm': '-4px -4px 10px #FFFFFF, 4px 4px 10px #CFD8E5',
        'neu-inset': 'inset -4px -4px 8px #FFFFFF, inset 4px 4px 8px #CFD8E5',
        glass: '0 8px 32px rgba(31, 41, 55, 0.06)',
        'glass-lg': '0 20px 50px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
