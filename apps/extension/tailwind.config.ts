import type { Config } from 'tailwindcss'
import tailwindAnimate from 'tailwindcss-animate'

export default {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      fontFamily: {
        // New design: SF Pro Display. macOS/iOS resolve -apple-system to SF Pro when the
        // Display face isn't installed; other platforms fall back until the files are bundled.
        sans: [
          '"SF Pro Display"',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'sans-serif',
        ],
        subjectivity: [
          'Subjectivity',
          '"SF Pro Display"',
          '-apple-system',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        bg: 'rgb(var(--latch-bg) / <alpha-value>)',
        fg: 'rgb(var(--latch-fg) / <alpha-value>)',
        muted: 'rgb(var(--latch-muted) / <alpha-value>)',
        primary: 'rgb(var(--latch-primary) / <alpha-value>)',
        surface: 'rgb(var(--latch-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--latch-surface-2) / <alpha-value>)',
        card: 'rgb(var(--latch-card) / <alpha-value>)',
        stroke: 'rgb(var(--latch-stroke) / <alpha-value>)',
        overlay: 'rgb(var(--latch-overlay) / <alpha-value>)',
        border: 'rgb(var(--latch-border) / <alpha-value>)',
      },
      boxShadow: {
        soft: 'none',
      },
      keyframes: {
        screenIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.35)', opacity: '0.65' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '70%': { opacity: '1', transform: 'scale(1.03)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        // Figma 1826:34859 — 2s loop, easeInOut per segment
        onboardingCoinFloatA: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '50%': { transform: 'translate(4.225px, -19.013px) rotate(-2.5deg)' },
        },
        // Figma 1826:34891 — top → rest → bottom; played alternate so it swings back instead of snapping
        onboardingCoinFloatB: {
          '0%': { transform: 'translate(5.668px, -24.939px) rotate(-3deg)' },
          '50%': { transform: 'translate(0, 0) rotate(0deg)' },
          '100%': { transform: 'translate(-5.668px, 24.939px) rotate(3deg)' },
        },
        // Figma 1826:34903 — 2s loop, peak at 60%
        onboardingCoinFloatC: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '60%': { transform: 'translate(0, -9.491px) rotate(-1.5deg)' },
        },
        // Figma 1525:22354 — passkey keys swing, 2s damped wobble, easeInOut per segment
        onboardingKeysSwing: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '16%': { transform: 'translate(-0.624px, 6.835px) rotate(-5deg)' },
          '36%': { transform: 'translate(0.927px, -5.413px) rotate(4deg)' },
          '55%': { transform: 'translate(-0.411px, 3.684px) rotate(-2.7deg)' },
          '72.5%': { transform: 'translate(0.325px, -2.173px) rotate(1.6deg)' },
          '89%': { transform: 'translate(-0.123px, 0.953px) rotate(-0.7deg)' },
        },
      },
      animation: {
        onboardingKeysSwing: 'onboardingKeysSwing 2s ease-in-out infinite',
        onboardingCoinFloatA: 'onboardingCoinFloatA 2s ease-in-out infinite',
        onboardingCoinFloatB: 'onboardingCoinFloatB 2s ease-in-out infinite alternate',
        onboardingCoinFloatC: 'onboardingCoinFloatC 2s ease-in-out infinite',
        screenIn: 'screenIn 220ms ease-out',
        pulseDot: 'pulseDot 1.25s ease-in-out infinite',
        pop: 'pop 380ms cubic-bezier(0.2, 0.9, 0.2, 1)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [tailwindAnimate],
} satisfies Config
