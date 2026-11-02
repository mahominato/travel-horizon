/** Design tokens: mountain blue, forest green, warm sand/ivory and a clay accent. */
export default {
  content: { relative: true, files: ["./web/index.html", "./web/src/**/*.{js,jsx}"] },
  theme: {
    extend: {
      colors: {
        ink: "#1b2830",
        ivory: "#fbf8f2",
        mountain: {
          50: "#eef3f6", 100: "#d8e4ea", 200: "#b1c9d5", 300: "#83a8bb", 400: "#5a87a0",
          500: "#3f6c86", 600: "#30566c", 700: "#264556", 800: "#1e3745", 900: "#152934", 950: "#0e1d25",
        },
        forest: {
          50: "#eef4f0", 100: "#d5e4da", 200: "#adc9b6", 300: "#7fa98d", 400: "#578a68",
          500: "#3e6f50", 600: "#305941", 700: "#274835", 800: "#1f392a", 900: "#16291e",
        },
        sand: {
          50: "#faf6ee", 100: "#f3ebdc", 200: "#e8dac0", 300: "#d9c39d", 400: "#c6a577", 500: "#ad8a5a", 600: "#8c6d44",
        },
        clay: { 50: "#fbf1ec", 100: "#f4dccf", 400: "#c97a55", 500: "#b5613b", 600: "#9a4d2c", 700: "#7c3d23" },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        display: ['"Literata Variable"', "Georgia", "Cambria", "Times New Roman", "serif"],
      },
      maxWidth: { site: "80rem" },
    },
  },
  plugins: [],
};
