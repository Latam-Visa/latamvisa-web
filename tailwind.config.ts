import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#050505',
        'bg-secondary': '#0D0D0D',
        'neon': '#C8FF00',
        'neon-dim': '#A8D900',
        'border-subtle': '#1A1A1A',
        'text-secondary': '#8A8A8A',
      },
      fontFamily: {
        sans: ['var(--font-monument)', 'PPMonumentExtended', 'sans-serif'],
        monument: ['var(--font-monument)', 'PPMonumentExtended', 'sans-serif'],
        funnel: ['var(--font-funnel)', 'FunnelDisplay', 'sans-serif'],
        nosifer: ['Nosifer', 'sans-serif'],
        iceland: ['Iceland', 'sans-serif'],
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-4px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(4px)' },
        }
      },
    },
  },
  plugins: [],
}

export default config
