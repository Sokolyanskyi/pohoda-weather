#!/usr/bin/env node
/**
 * Подготовка ассетов Windows-приложения:
 * 1. renderer/themes.json — палитры всех тем приложения (читаются из
 *    lib/theme/index.ts, чтобы цвет виджета совпадал с цветом приложения);
 * 2. widget/icons.svg — набор иконок погоды (тот же спрайт, что в превью);
 * 3. build/icon.png — иконка установщика;
 * 4. renderer/i18n.json — строки виджетов (scripts/sync-strings.mjs).
 *
 * Запуск: node native/desktop/scripts/sync-assets.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const here = import.meta.dirname;
const desktop = path.resolve(here, "..");
const root = path.resolve(desktop, "..", "..");

/* ------------------------------------------------------------------ темы */

const themeSource = readFileSync(path.join(root, "lib", "theme", "index.ts"), "utf8");

/** Блок `id: { ... }` внутри THEME_META: scheme, barColor и preview-цвета. */
function parseThemes(source) {
  const start = source.indexOf("export const THEME_META");
  if (start < 0) throw new Error("THEME_META не найден");
  const body = source.slice(start);
  const themes = {};
  const re =
    /(\w+|"[\w-]+"):\s*\{\s*scheme:\s*"(light|dark)",\s*barColor:\s*"([^"]+)",\s*preview:\s*\{\s*bg:\s*"([^"]+)",\s*card:\s*"([^"]+)",\s*accent:\s*"([^"]+)",\s*line:\s*"([^"]+)"/g;
  let match;
  while ((match = re.exec(body)) !== null) {
    const id = match[1].replace(/"/g, "");
    themes[id] = {
      scheme: match[2],
      bar: match[3],
      bg: match[4],
      card: match[5],
      accent: match[6],
      line: match[7],
    };
  }
  return themes;
}

const themes = parseThemes(themeSource);
const themeCount = Object.keys(themes).length;
if (themeCount < 20) throw new Error(`тем найдено мало: ${themeCount}`);
mkdirSync(path.join(desktop, "renderer"), { recursive: true });
writeFileSync(
  path.join(desktop, "renderer", "themes.json"),
  `${JSON.stringify(themes, null, 1)}\n`,
  "utf8",
);
console.log(`[assets] тем: ${themeCount}`);

/* ---------------------------------------------------------------- иконки */

const sprite = path.join(root, "widgets", "previews", "assets", "wx-icons.svg");
if (!existsSync(sprite)) throw new Error(`нет спрайта иконок: ${sprite}`);
mkdirSync(path.join(desktop, "widget"), { recursive: true });
copyFileSync(sprite, path.join(desktop, "widget", "icons.svg"));
console.log("[assets] widget/icons.svg обновлён");

/* ---------------------------------------------------------------- иконка */

const png = path.join(root, "public", "icons", "icon-512.png");
if (existsSync(png)) {
  mkdirSync(path.join(desktop, "build"), { recursive: true });
  copyFileSync(png, path.join(desktop, "build", "icon.png"));
  console.log("[assets] build/icon.png обновлён");
}

/* ------------------------------------------------------------------ строки */

execFileSync(process.execPath, [path.join(here, "sync-strings.mjs")], {
  stdio: "inherit",
  cwd: desktop,
});
