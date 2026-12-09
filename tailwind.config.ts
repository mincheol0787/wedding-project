import type { Config } from "tailwindcss";

// 코드 곳곳의 text-ink/62 같은 1% 단위 투명도가 실제 CSS로 만들어지도록 0~100 전부를 등록한다(기본은 5 단위).
const opacity = Object.fromEntries(Array.from({ length: 101 }, (_, i) => [String(i), String(i / 100)]));

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./server/**/*.{ts,tsx}",
    "./remotion/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#242424",
        porcelain: "#F8F6F2",
        rose: "#B76E79",
        sage: "#7F927D",
        gold: "#B99A5B"
      },
      opacity,
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui"]
      }
    }
  },
  plugins: []
};

export default config;
