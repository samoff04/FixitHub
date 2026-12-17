import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        raised: "rgb(var(--raised) / <alpha-value>)",
        line: { DEFAULT: "rgb(var(--line) / <alpha-value>)", strong: "rgb(var(--line-strong) / <alpha-value>)" },
        ink: {
          DEFAULT: "rgb(var(--ink) / <alpha-value>)",
          muted: "rgb(var(--ink-muted) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)",
          on: "rgb(var(--ink-on) / <alpha-value>)",
        },
        brand: {
          DEFAULT: "rgb(var(--brand) / <alpha-value>)",
          hover: "rgb(var(--brand-hover) / <alpha-value>)",
          soft: "rgb(var(--brand) / var(--soft-a))",
          text: "rgb(var(--brand-text) / <alpha-value>)",
        },
        signal: { DEFAULT: "rgb(var(--signal) / <alpha-value>)", soft: "rgb(var(--signal) / var(--soft-a))" },
      },
      borderColor: { DEFAULT: "rgb(var(--line) / 1)" },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { "2xl": "1.125rem" },
      boxShadow: {
        card: "0 1px 2px rgb(var(--shadow) / var(--sh-1)), 0 12px 32px -16px rgb(var(--shadow) / var(--sh-2))",
        pop: "0 24px 60px -16px rgb(var(--shadow) / var(--sh-3)), 0 0 0 1px rgb(var(--ring-edge) / var(--edge-a))",
        float: "0 18px 50px -16px rgb(var(--shadow) / var(--sh-3)), 0 0 0 1px rgb(var(--ring-edge) / var(--edge-a))",
      },
      keyframes: {
        ring: { from: { strokeDashoffset: "var(--ring-circ)" }, to: { strokeDashoffset: "var(--ring-off)" } },
        grow: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        toastbar: { from: { transform: "scaleX(1)" }, to: { transform: "scaleX(0)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        slot: {
          "0%": { opacity: "0", transform: "translateX(18px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateX(0) scale(1)" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pop: {
          from: { opacity: "0", transform: "translateY(-6px) scale(0.97)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        navIn: {
          from: { opacity: "0", transform: "translateY(-14px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pulseDot: {
          "0%": { boxShadow: "0 0 0 0 rgba(16,185,129,0.5)" },
          "100%": { boxShadow: "0 0 0 8px rgba(16,185,129,0)" },
        },
      },
      animation: {
        ring: "ring 1s cubic-bezier(0.22,1,0.36,1) 0.1s both",
        grow: "grow 0.8s cubic-bezier(0.22,1,0.36,1) 0.1s both",
        toastbar: "toastbar 4s linear forwards",
        float: "float 7s ease-in-out infinite",
        slot: "slot 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fadeIn 0.35s cubic-bezier(0.22,1,0.36,1) both",
        pop: "pop 0.16s ease-out both",
        "slide-up": "slideUp 0.25s cubic-bezier(0.22,1,0.36,1) both",
        "nav-in": "navIn 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "pulse-dot": "pulseDot 1.8s ease-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
