#!/usr/bin/env node
/**
 * Один источник иконок погоды для всех виджетов:
 *  - Android vector drawables  -> android/app/src/main/res/drawable/wx_*.xml
 *  - SVG-спрайт для превью      -> widgets/previews/assets/wx-icons.svg
 *
 * Геометрия та же, что в приложении: облако повторяет CLOUD_PATH из
 * components/WeatherIcon.tsx, поэтому виджет и приложение рисуют одно небо.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const androidDrawable = path.join(
  root,
  "android",
  "app",
  "src",
  "main",
  "res",
  "drawable",
);
const previewAssets = path.join(root, "widgets", "previews", "assets");

const CLOUD = "M17 44a9 9 0 0 1 .6-17.9 13 13 0 0 1 24.6-1.6A9.5 9.5 0 0 1 47 44Z";
const SUN = "#f59e0b";
const MOON = "#c7d2fe";
const CLOUD_LINE = "#8fa3c7";
const CLOUD_FILL = "#1e293b";
const DROP = "#38bdf8";
const SNOW = "#7dd3fc";
const BOLT = "#fbbf24";
const FOG = "#94a3b8";

function circle(cx, cy, r, color) {
  return {
    d: `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`,
    fill: color,
  };
}

function line(x1, y1, x2, y2, color, w = 3) {
  return { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: color, w };
}

function rays(cx, cy, inner, outer, color, w = 3) {
  const out = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    out.push(
      line(
        cx + Math.cos(a) * inner,
        cy + Math.sin(a) * inner,
        cx + Math.cos(a) * outer,
        cy + Math.sin(a) * outer,
        color,
        w,
      ),
    );
  }
  return out;
}

function cloud({ dx = 0, dy = 0, fill = CLOUD_FILL, stroke = CLOUD_LINE } = {}) {
  return {
    d: CLOUD,
    fill,
    stroke,
    w: 2.6,
    transform: dx || dy ? `translate(${dx} ${dy})` : undefined,
  };
}

function moon(cx = 32, cy = 28) {
  return {
    d: `M${cx + 9} ${cy - 13}a14 14 0 1 0 8 24 12 12 0 0 1-8-24Z`,
    fill: MOON,
  };
}

function drop(x, y, len = 5) {
  return line(x, y, x - 1.4, y + len, DROP, 2.6);
}

function flake(x, y, r = 2.6) {
  const parts = [];
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI) / 3;
    parts.push(
      line(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, SNOW, 1.8),
    );
  }
  return { d: parts.map((p) => p.d).join(""), stroke: SNOW, w: 1.8 };
}

function bolt() {
  return { d: "M33 42l-6 11h5l-2.6 8 9.6-12.4h-5.2L38 42Z", fill: BOLT };
}

const icons = {
  clear_day: () => [circle(32, 30, 10, SUN), ...rays(32, 30, 13.5, 18.5, SUN)],
  clear_night: () => [moon()],
  partly_day: () => [circle(24, 22, 6.5, SUN), ...rays(24, 22, 9.5, 13.5, SUN, 2.6), cloud()],
  partly_night: () => [moon(25, 20), cloud()],
  cloudy: () => [cloud()],
  overcast: () => [cloud({ dx: 5, dy: -5, fill: "#16223a" }), cloud()],
  fog: () => [cloud(), line(18, 50, 46, 50, FOG, 2.6), line(21, 55, 43, 55, FOG, 2.6)],
  drizzle: () => [cloud(), drop(25, 49, 4), drop(34, 51, 4), drop(43, 49, 4)],
  rain: () => [cloud(), drop(23, 49, 6), drop(32, 51, 6), drop(41, 49, 6)],
  heavy_rain: () => [
    cloud(),
    drop(21, 48, 8),
    drop(29, 50, 8),
    drop(37, 48, 8),
    drop(45, 50, 8),
  ],
  snow: () => [cloud(), flake(24, 52), flake(33, 54), flake(42, 52)],
  sleet: () => [cloud(), drop(23, 49, 5), flake(32, 53, 2.4), drop(41, 49, 5)],
  thunder: () => [cloud(), bolt()],
  hail: () => [cloud(), circle(24, 53, 2.6, SNOW), circle(34, 55, 2.6, SNOW), circle(44, 53, 2.6, SNOW)],
};

function vectorXml(elements) {
  const paths = elements
    .map((el) => {
      const attrs = [`android:pathData="${el.d}"`];
      attrs.push(`android:fillColor="${el.fill ?? "#00000000"}"`);
      if (el.stroke) {
        attrs.push(`android:strokeColor="${el.stroke}"`);
        attrs.push(`android:strokeWidth="${el.w ?? 2.6}"`);
        attrs.push('android:strokeLineCap="round"');
        attrs.push('android:strokeLineJoin="round"');
      }
      if (el.transform) {
        // Vector drawables have no per-path transform: bake the offset into a group.
        return `  <group android:translateX="${el.transform.match(/translate\(([-\d.]+)/)?.[1] ?? 0}" android:translateY="${el.transform.match(/\s([-\d.]+)\)/)?.[1] ?? 0}">\n    <path ${attrs.join(" ")} />\n  </group>`;
      }
      return `  <path ${attrs.join(" ")} />`;
    })
    .join("\n");
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="64dp"
    android:height="64dp"
    android:viewportWidth="64"
    android:viewportHeight="64">
${paths}
</vector>
`;
}

function svgSymbol(name, elements) {
  const inner = elements
    .map((el) => {
      const fill = el.fill ?? "none";
      const stroke = el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.w ?? 2.6}" stroke-linecap="round" stroke-linejoin="round"` : "";
      const transform = el.transform ? ` transform="${el.transform}"` : "";
      return `    <path d="${el.d}" fill="${fill}"${stroke}${transform}/>`;
    })
    .join("\n");
  return `  <symbol id="wx-${name}" viewBox="0 0 64 64">\n${inner}\n  </symbol>`;
}

mkdirSync(androidDrawable, { recursive: true });
mkdirSync(previewAssets, { recursive: true });

for (const [name, build] of Object.entries(icons)) {
  const elements = build();
  writeFileSync(path.join(androidDrawable, `wx_${name}.xml`), vectorXml(elements));
}

const sprite = `<svg xmlns="http://www.w3.org/2000/svg">\n${Object.entries(icons)
  .map(([name, build]) => svgSymbol(name, build()))
  .join("\n")}\n</svg>\n`;
writeFileSync(path.join(previewAssets, "wx-icons.svg"), sprite);

console.log(`[icons] ${Object.keys(icons).length} иконок -> drawable/ и previews/assets/wx-icons.svg`);
