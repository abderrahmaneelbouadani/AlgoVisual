export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-base': '#0C0E14',
        'bg-surface': '#131620',
        'bg-elevated': '#1A1D2E',
        'bg-overlay': '#21253A',
        'accent': '#6366F1',
        'accent-light': '#818CF8',
        'accent-dim': 'rgba(99,102,241,0.12)',
        'success': '#34D399',
        'warning': '#FBBF24',
        'error': '#F87171',
        'info': '#38BDF8',
        'text-primary': '#E2E8F0',
        'text-secondary': '#94A3B8',
        'text-muted': '#475569',
      },
      fontFamily: {
        sans: ['Sora', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}