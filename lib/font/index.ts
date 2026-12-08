/**
 * Fonts — the interface typeface plus ten system stacks. "inter" is the
 * bundled variable font (public/fonts), the rest resolve to fonts already on
 * the device. Applied via html[data-font]; "system" is the stack declared on
 * :root in globals.css.
 */

export const FONTS = [
  "inter",
  "system",
  "grotesk",
  "geometric",
  "humanist",
  "rounded",
  "serif",
  "elegant",
  "slab",
  "condensed",
  "mono",
] as const;

export type FontId = (typeof FONTS)[number];

export const DEFAULT_FONT: FontId = "inter";

const FONT_SET = new Set<string>(FONTS);

export function isFont(value: unknown): value is FontId {
  return typeof value === "string" && FONT_SET.has(value);
}

export function applyFont(font: FontId): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-font", font);
}
