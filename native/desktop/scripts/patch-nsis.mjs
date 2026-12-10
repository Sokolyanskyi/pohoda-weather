#!/usr/bin/env node
/**
 * Локальный патч NSIS-таргета electron-builder.
 *
 * На Windows 11 системные вотчеры (CryptSvc, WSearch) иногда хватают только что
 * созданный стаб установщика и держат его хендлы открытыми. Второй проход
 * makensis пишет в тот же файл и падает с «Can't open output file». Патч
 * освобождает путь перед вторым проходом (хендлы открыты с FILE_SHARE_DELETE,
 * поэтому unlink проходит, а новый файл создаётся заново).
 *
 * Запуск: node scripts/patch-nsis.mjs (входит в prepack)
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const target = path.resolve(
  import.meta.dirname,
  "..",
  "node_modules",
  "app-builder-lib",
  "out",
  "targets",
  "nsis",
  "NsisTarget.js",
);

const marker = "await (0, fs_extra_1.remove)(installerPath);";

let source;
try {
  source = readFileSync(target, "utf8");
} catch {
  console.log("[patch-nsis] NsisTarget.js не найден — пропуск");
  process.exit(0);
}

if (source.includes(marker)) {
  console.log("[patch-nsis] уже пропатчен");
  process.exit(0);
}

const anchor = `        await packager.sign(uninstallerPath);
        delete defines.BUILD_UNINSTALLER;`;

if (!source.includes(anchor)) {
  console.log("[patch-nsis] якорь не найден — версия electron-builder другая, патч не применён");
  process.exit(0);
}

const patched = source.replace(
  anchor,
  `        await packager.sign(uninstallerPath);
        // Локальный патч: освобождаем путь установщика перед вторым проходом makensis.
        await (0, fs_extra_1.remove)(installerPath);
        delete defines.BUILD_UNINSTALLER;`,
);

writeFileSync(target, patched, "utf8");
console.log("[patch-nsis] патч применён");
