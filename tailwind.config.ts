import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F6FA",
        surface: "#FFFFFF",
        raised: "#F0F2F8",
        line: { DEFAULT: "#E3E6EF", strong: "#CBD1E1" },
        ink: { DEFAULT: "#0B1020", muted: "#55607A", faint: "#6B7490" },
        brand: {
          DEFAULT: "#4F46E5",
          hover: "#4338CA",
          soft: "rgba(79,70,229,0.09)",
          text: "#4338CA",
        },
        signal: { DEFAULT: "#059669", soft: "rgba(16,185,129,0.12)" },
      },
      borderColor: { DEFAULT: "#E3E6EF" },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { "2xl": "1.125rem" },
      boxShadow: {
        card: "0 1px 2px rgba(11,16,32,0.04), 0 12px 32px -16px rgba(11,16,32,0.12)",
        pop: "0 24px 60px -16px rgba(11,16,32,0.25), 0 0 0 1px rgba(11,16,32,0.06)",
        float: "0 18px 50px -16px rgba(11,16,32,0.28), 0 0 0 1px rgba(11,16,32,0.05)",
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
