import plugin from "tailwindcss/plugin";

const c = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./app/**/*.tsx", "./components/**/*.tsx"],
  theme: {
    extend: {
      colors: {
        canvas: c("canvas"),
        surface: c("surface"),
        raised: c("raised"),
        tint: c("tint"),
        navy: c("navy"),
        "navy-ink": c("navy-ink"),
        ink: c("ink"),
        muted: c("muted"),
        line: c("line"),
        accent: c("accent"),
        blue: c("blue"),
        coral: c("coral"),
        "coral-ink": c("coral-ink"),
        ok: c("ok"),
        warn: c("warn"),
        danger: c("danger"),
        info: c("info"),
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: { lift: "var(--shadow-lift)" },
    },
  },
  plugins: [plugin(({ addVariant }) => { addVariant("light", ".light &"); })],
};
