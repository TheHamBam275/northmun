import type { Config } from 'tailwindcss';

// Every colour resolves to a semantic token in src/styles/tokens.css.
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT: 'var(--surface-primary)', inverse: 'var(--surface-inverse)', elevated: 'var(--surface-elevated)' },
        ink: { DEFAULT: 'var(--ink-primary)', 2: 'var(--ink-secondary)' },
        accent: 'var(--accent-brand)',
        cta: { DEFAULT: 'var(--cta-bg)', ink: 'var(--cta-ink)' },
        hairline: 'var(--border-hairline)',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      transitionTimingFunction: { brand: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      letterSpacing: { display: '-0.025em', meta: '0.14em' },
    },
  },
  plugins: [],
};
export default config;
