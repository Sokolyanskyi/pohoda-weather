#!/usr/bin/env node
/**
 * Условия погоды для виджетов берутся из словарей приложения, чтобы виджет и
 * приложение называли одно и то же одинаково. Пишет values-<lang>/widgets_conditions.xml.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const messagesDir = path.join(root, "lib", "i18n", "messages");
const resDir = path.join(root, "android", "app", "src", "main", "res");

const LANGS = ["en", "ru", "uk", "pl", "de", "es"];

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "\\'");
}

for (const lang of LANGS) {
  const source = readFileSync(path.join(messagesDir, `${lang}.ts`), "utf8");
  const entries = [];
  const re = /"cond\.([a-z-]+)":\s*"((?:[^"\\]|\\.)*)"/g;
  let match;
  while ((match = re.exec(source)) !== null) {
    const name = `w_cond_${match[1].replace(/-/g, "_")}`;
    entries.push(`    <string name="${name}">${escapeXml(match[2])}</string>`);
  }
  const dir = lang === "en" ? path.join(resDir, "values") : path.join(resDir, `values-${lang}`);
  mkdirSync(dir, { recursive: true });
  const xml = `<?xml version="1.0" encoding="utf-8"?>\n<!-- Сгенерировано widgets/scripts/gen-widget-strings.mjs из lib/i18n/messages/${lang}.ts -->\n<resources>\n${entries.join("\n")}\n</resources>\n`;
  writeFileSync(path.join(dir, "widgets_conditions.xml"), xml);
  console.log(`[strings] ${lang}: ${entries.length} условий`);
}
