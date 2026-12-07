#!/usr/bin/env node
/**
 * Сборка веб-части APK: статический экспорт Next.js + перенос в android/.
 *
 * Почему не просто `next build`: в статическом экспорте нет серверных /api/*,
 * и Next падает на них. Поэтому на время сборки папка app/api временно убирается
 * из дерева роутов и возвращается обратно (в finally — даже если сборка упала).
 * Клиентские запросы вместо роутов обслуживает lib/client/net.ts.
 *
 * Дальше APK собирается Gradle: android/gradlew assembleRelease.
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const apiDir = path.join(root, "app", "api");
const stashDir = path.join(root, ".apk-build", "api");

function run(command, args, env, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} завершился с кодом ${result.status}`);
  }
}

const env = {
  BUILD_TARGET: "apk",
  NODE_ENV: "production",
};

let stashed = false;

try {
  // Свежий кэш: типы .next ссылаются на роуты app/api, которых в этой сборке нет.
  rmSync(path.join(root, ".next"), { recursive: true, force: true });
  if (existsSync(apiDir)) {
    mkdirSync(path.dirname(stashDir), { recursive: true });
    rmSync(stashDir, { recursive: true, force: true });
    renameSync(apiDir, stashDir);
    stashed = true;
  }

  console.log("[apk] next build (static export)…");
  run("npx", ["next", "build"], env);
} finally {
  if (stashed) {
    rmSync(apiDir, { recursive: true, force: true });
    renameSync(stashDir, apiDir);
    console.log("[apk] app/api восстановлен");
  }
}

const outDir = path.join(root, "out");
if (!existsSync(path.join(outDir, "index.html"))) {
  throw new Error("Статический экспорт не создал out/index.html");
}

/**
 * Next с `trailingSlash` складывает payload вложенного сегмента в каталог
 * (gas/__next.gas/__PAGE__.txt), а клиент запрашивает плоское имя
 * (gas/__next.gas.__PAGE__.txt). На статическом хостинге это 404, и каждый
 * переход превращается в полную перезагрузку. Дублируем файлы под именем,
 * которое ждёт клиент — переходы остаются мгновенными.
 */
function flattenRscPayloads(dir) {
  let copied = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    const page = path.join(full, "__PAGE__.txt");
    if (entry.name.startsWith("__next.") && existsSync(page)) {
      copyFileSync(page, path.join(dir, `${entry.name}.__PAGE__.txt`));
      copied += 1;
    }
    copied += flattenRscPayloads(full);
  }
  return copied;
}

const flattened = flattenRscPayloads(outDir);
console.log(`[apk] payload-файлов продублировано: ${flattened}`);

console.log("[apk] cap sync android…");
run("npx", ["cap", "sync", "android"], env);

console.log("[apk] готово: out/ обновлён, android/ синхронизирован");
if (process.argv.includes("--assemble")) {
  console.log("[apk] gradle assembleRelease…");
  const androidDir = path.join(root, "android");
  run(
    process.platform === "win32" ? "gradlew.bat" : "sh ./gradlew",
    ["assembleRelease", "--no-daemon"],
    { ...env, ANDROID_HOME: process.env.ANDROID_HOME ?? process.env.LOCALAPPDATA + "\\Android\\Sdk" },
    androidDir,
  );
  console.log(
    "[apk] APK: " + path.join(root, "android", "app", "build", "outputs", "apk", "release"),
  );
}

// Файл нужен, чтобы сборка стартовала без предупреждений сборщика.
writeFileSync(path.join(root, ".apk-build", ".keep"), "");
