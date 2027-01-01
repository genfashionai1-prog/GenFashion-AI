export type Hsl = { h: number; s: number; l: number };

export function normalizeHex(input: string): string {
  let value = (input || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(value)) value = value.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(value)) return "#5f74ff";
  return `#${value.toLowerCase()}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = normalizeHex(hex).slice(1);
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

export function rgbToHsl({ r, g, b }: { r: number; g: number; b: number }): Hsl {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const sn = s / 100, ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = ((h % 360) + 360) % 360 / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const m = ln - c / 2;
  let [r, g, b] = [0, 0, 0];
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function hexToHsl(hex: string): Hsl {
  return rgbToHsl(hexToRgb(hex));
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const lin = [r, g, b].map((v) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export type Harmony = { id: string; colors: string[] };

export function buildHarmonies(baseHex: string): Harmony[] {
  const base = normalizeHex(baseHex);
  const { h, s, l } = hexToHsl(base);
  const tone = (shift: number, sat = s, light = l) => hslToHex({ h: h + shift, s: sat, l: light });
  return [
    { id: "complementary", colors: [base, tone(180, Math.max(s, 30), Math.min(80, l + 20)), tone(180, s, l), tone(180, Math.max(s, 25), Math.max(18, l - 28))] },
    { id: "analogous", colors: [tone(-38, Math.max(s, 28), Math.min(86, l + 16)), tone(-18), base, tone(18), tone(38, Math.max(s, 28), Math.max(20, l - 14))] },
    { id: "triadic", colors: [base, tone(120, Math.max(s, 30), l), tone(240, Math.max(s, 30), l), tone(120, 14, Math.min(90, l + 28)), tone(240, 12, Math.max(16, l - 26))] },
    { id: "neutral", colors: [base, tone(0, 6, 96), tone(0, 8, 82), tone(0, 10, 42), tone(0, 8, 14)] },
  ];
}

export const colorPresets: { name: string; hex: string }[] = [
  { name: "Cobalt", hex: "#3d50e0" },
  { name: "Violet", hex: "#7c5cff" },
  { name: "Camel", hex: "#c99a6b" },
  { name: "Olive", hex: "#6f7752" },
  { name: "Rust", hex: "#a9552f" },
  { name: "Ink", hex: "#15151a" },
  { name: "Rose", hex: "#c96b8a" },
  { name: "Teal", hex: "#2f8f8a" },
];
