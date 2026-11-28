import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep charcoal / near-black base ramp.
        // Retained ONLY for the black NEO product render + 3D hero canvas — the
        // product itself stays graphite with teal lighting for contrast.
        base: {
          DEFAULT: '#06080a',
          950: '#06080a',
          900: '#0a0d11',
          800: '#0f141a',
          700: '#161c24',
          600: '#1f2732',
        },
        // Bright accents used exclusively for the black NEO product lighting.
        neon: {
          cyan: '#57e0ff',
          green: '#69f0b4',
        },

        // ────────────────────────────────────────────────────────────
        //  Unified DARK product theme (navy + sky-blue) — the single source
        //  of truth for the whole site. Token names are kept for a drop-in
        //  cascade; `ivory`/`card`/`ink` now carry dark-theme values.
        // ────────────────────────────────────────────────────────────
        ivory: '#070B14', // primary background (app main + landing)
        sand: '#0B1322', // secondary background / sidebar
        card: {
          DEFAULT: '#0F1826', // primary card surface
          soft: '#0B1422', // soft card / inset surface
        },
        ink: {
          DEFAULT: '#E8F0FB', // primary text (near-white)
          soft: '#9FB2C9', // secondary text
          muted: '#647387', // muted / tertiary text
        },
        line: 'rgba(255,255,255,0.10)', // hairline border on dark
        teal: {
          DEFAULT: '#38B6FF', // primary accent (sky blue)
          soft: '#0F2A42', // accent tint fill (dark blue)
        },
        positive: {
          DEFAULT: '#5CC98F', // healthy / focused
          soft: '#10311F',
        },
        highlight: '#F4C84A', // warm yellow (fills, badges)
        warm: '#E7A54A', // warm orange — cognitive load / fatigue
        warning: '#E7A54A',
        danger: '#F0776E', // soft red — errors only
        coral: '#E28560',
        lime: '#C6E85A',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
      maxWidth: {
        container: '1200px',
      },
      borderRadius: {
        card: '18px',
      },
      boxShadow: {
        // Deep shadow for dark surfaces.
        card: '0 14px 40px rgba(0, 0, 0, 0.45)',
        'card-hover': '0 20px 50px rgba(0, 0, 0, 0.55)',
        // Bright glows — reserved for the 3D NEO product lighting only.
        glow: '0 0 40px -12px rgba(87, 224, 255, 0.35)',
        'glow-green': '0 0 40px -12px rgba(105, 240, 180, 0.35)',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'grain-shift': {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '25%': { transform: 'translate(-2%, 1%)' },
          '50%': { transform: 'translate(1%, -2%)' },
          '75%': { transform: 'translate(-1%, 2%)' },
        },
      },
      animation: {
        'pulse-soft': 'pulse-soft 3.5s ease-in-out infinite',
        float: 'float 6s ease-in-out infinite',
        'grain-shift': 'grain-shift 8s steps(4) infinite',
      },
    },
  },
  plugins: [],
}

export default config
