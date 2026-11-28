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
        //  App/auth theme: Navy + Cream + Coral. Token names kept for a
        //  drop-in cascade; the landing is hardcoded and keeps its own look.
        //  ivory=navy bg · ink=cream text · teal=coral accent.
        // ────────────────────────────────────────────────────────────
        ivory: '#142130', // primary background (navy)
        sand: '#0F1A27', // secondary background / sidebar
        card: {
          DEFAULT: '#1B2A3B', // primary card surface
          soft: '#16232F', // soft card / inset surface
        },
        ink: {
          DEFAULT: '#FEEDE0', // primary text (cream)
          soft: '#CBBDB1', // secondary text (muted cream)
          muted: '#8F8579', // muted / tertiary text
        },
        line: 'rgba(254,237,224,0.12)', // cream-tinted hairline on navy
        teal: {
          DEFAULT: '#FF6B58', // primary accent (coral)
          soft: '#3A211C', // accent tint fill
        },
        positive: {
          DEFAULT: '#5CC98F', // healthy / focused
          soft: '#10311F',
        },
        highlight: '#F4C84A', // warm yellow (fills, badges)
        warm: '#E7A54A', // warm orange — cognitive load / fatigue
        warning: '#E7A54A',
        danger: '#F0776E', // soft red — errors only
        coral: '#FF6B58',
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
