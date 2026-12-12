import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        base: "#0a0b0f",
        surface: "#10121a",
        raised: "#171a24",
        line: { DEFAULT: "#232736", strong: "#323849" },
        ink: { DEFAULT: "#e8eaf0", muted: "#9aa1b2", faint: "#687085" },
        brand: {
          DEFAULT: "#6366f1",
          hover: "#5558e8",
          soft: "rgba(99,102,241,0.14)",
          text: "#a5a8fb",
        },
      },
      borderColor: { DEFAULT: "#232736" },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        pop: "0 16px 40px -12px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)",
      },
      keyframes: {
        ring: { from: { strokeDashoffset: "var(--ring-circ)" }, to: { strokeDashoffset: "var(--ring-off)" } },
        grow: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        toastbar: { from: { transform: "scaleX(1)" }, to: { transform: "scaleX(0)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        slot: {
          "0%": { opacity: "0", transform: "translateX(18px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateX(0) scale(1)" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pop: {
          from: { opacity: "0", transform: "translateY(-4px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        ring: "ring 0.9s cubic-bezier(0.22,1,0.36,1) 0.1s both",
        grow: "grow 0.7s cubic-bezier(0.22,1,0.36,1) 0.1s both",
        toastbar: "toastbar 4s linear forwards",
        float: "float 5s ease-in-out infinite",
        slot: "slot 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fadeIn 0.18s ease-out both",
        pop: "pop 0.14s ease-out both",
        "slide-up": "slideUp 0.2s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;