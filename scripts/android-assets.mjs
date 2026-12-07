#!/usr/bin/env node
/**
 * Иконки лаунчера, сплэш и PWA-иконки из одного источника: assets/icon-glyph.svg.
 *
 *   npm run apk:assets
 *
 * Знак (солнце + облако) живёт в assets/icon-glyph.svg. Фон, скругления, поля
 * и раскладка по плотностям собираются здесь, поэтому правка одной фигуры
 * обновляет и лаунчер, и сплэш, и web-иконки.
 *
 * Что пишется в android/app/src/main/res:
 *   mipmap-*\/ic_launcher.png             48dp, скруглённый квадрат (API < 26)
 *   mipmap-*\/ic_launcher_round.png       48dp, круг (API < 26)
 *   mipmap-*\/ic_launcher_foreground.png  108dp, знак в безопасной зоне (API 26+)
 *   mipmap-*\/ic_launcher_monochrome.png  108dp, силуэт для тематических иконок (API 33+)
 *   drawable-*\/splash_logo.png           128dp, знак для layer-list сплэша
 *   drawable-*\/splash_icon.png           288dp, знак для системного сплэша (API 31+)
 *
 * Плюс public/icons/*.png для манифеста PWA.
 *
 * Внимание: старые drawable-*\/splash.png удаляются — их место занимает
 * drawable/splash.xml (градиент + центрированный знак), иначе AAPT ругается
 * на дубликат ресурса splash.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const res = path.join(root, "android", "app", "src", "main", "res");
const publicIcons = path.join(root, "public", "icons");
const glyphFile = path.join(root, "assets", "icon-glyph.svg");

const BG_TOP = "#0c1430";
const BG_MID = "#1d2a6d";
const BG_BOTTOM = "#4238a8";
const CORNER = 116; // скругление в координатах viewBox 512
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/**
 * Плотности Android: суффикс каталога → множитель относительно mdpi.
 * safeZone — диаметр гарантированно видимой области адаптивной иконки, dp.
 * Лаунчер показывает центральные 72 из 108dp, поэтому знак вписывается
 * в круг 66dp — иначе на круглой маске срезаются углы облака.
 */
const DENSITIES = [
  ["mdpi", 1],
  ["hdpi", 1.5],
  ["xhdpi", 2],
  ["xxhdpi", 3],
  ["xxxhdpi", 4],
];

const ADAPTIVE_FILL = 0.45;

if (!existsSync(glyphFile)) throw new Error(`нет ${glyphFile}`);

const glyphSvg = readFileSync(glyphFile, "utf8");
const glyphInner = glyphSvg.slice(
  glyphSvg.indexOf(">", glyphSvg.indexOf("<svg")) + 1,
  glyphSvg.lastIndexOf("</svg>"),
);

const sunElement = glyphInner.match(/<circle\b[^>]*\bid="sun"[^>]*\/>/)?.[0];
const cloudElement = glyphInner.match(/<g\b[^>]*\bid="cloud"[^>]*>[\s\S]*?<\/g>/)?.[0];
const raysElement = glyphInner.match(/<g\b[^>]*\bid="rays"[^>]*>[\s\S]*?<\/g>/)?.[0];
if (!sunElement || !cloudElement || !raysElement) {
  throw new Error('в assets/icon-glyph.svg нет элементов id="sun", id="cloud" и id="rays"');
}
const cloudInner = cloudElement.slice(cloudElement.indexOf(">") + 1, cloudElement.lastIndexOf("</g>"));
const raysInner = raysElement.slice(raysElement.indexOf(">") + 1, raysElement.lastIndexOf("</g>"));

/** Полная иконка: градиентный фон + знак. radius = 0 → full-bleed, scale — заполнение. */
function iconSvg(radius = 0, scale = 1) {
  const glyph =
    scale === 1
      ? glyphInner
      : `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${glyphInner}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${BG_TOP}"/>
      <stop offset="0.55" stop-color="${BG_MID}"/>
      <stop offset="1" stop-color="${BG_BOTTOM}"/>
    </linearGradient>
    <!-- Ореол солнца: тёплое пятно на фоне. Живёт здесь, а не в знаке, чтобы
         полупрозрачные края не раздували bbox при обрезке. -->
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffc85a" stop-opacity="0.42"/>
      <stop offset="0.5" stop-color="#ffb84d" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#ffb84d" stop-opacity="0"/>
    </radialGradient>
    <!-- Затемнение по краям: держит знак в кадре, не даёт фону «уплывать». -->
    <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#04060f" stop-opacity="0.45"/>
    </radialGradient>
    <clipPath id="bgClip">
      <rect width="512" height="512" rx="${radius}"/>
    </clipPath>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#bg)"/>
  <g clip-path="url(#bgClip)">
    <circle cx="306" cy="202" r="176" fill="url(#halo)"/>
  </g>
  <rect width="512" height="512" rx="${radius}" fill="url(#vignette)"/>
  ${glyph}
</svg>`;
}

const ICON_ROUNDED = iconSvg(CORNER, 1.2); // лаунчер до API 26, маски нет
const ICON_ROUND = iconSvg(0, 1.0); // круглый лаунчер до API 26
const ICON_ANY = iconSvg(0, 1.15); // PWA "any" и apple-touch
const ICON_MASKABLE = iconSvg(0, 1.0); // PWA maskable — с запасом под обрезку

/**
 * Монохромный слой: тот же знак, но солнце отделено от облака зазором.
 * Без зазора силуэт слипается в бесформенную кляксу.
 */
const GLYPH_MONO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <mask id="sunGap" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <rect width="512" height="512" fill="#ffffff"/>
      <g fill="#000000" stroke="#000000" stroke-width="18" stroke-linejoin="round">${cloudInner}</g>
    </mask>
  </defs>
  <g stroke="#ffffff" stroke-width="11" stroke-linecap="round">${raysInner}</g>
  <g fill="#ffffff">
    ${sunElement.replace('fill="url(#sun)"', 'fill="#ffffff" mask="url(#sunGap)"')}
    ${cloudInner}
  </g>
</svg>`;

async function raster(svg, size) {
  return sharp(Buffer.from(svg), { density: 288 })
    .resize(size, size, { fit: "contain", kernel: "lanczos3", background: TRANSPARENT })
    .png()
    .toBuffer();
}

/** Знак, обрезанный по содержимому и вписанный в долю fill от холста. */
async function centeredGlyph(size, fill, source = glyphSvg) {
  const tight = await sharp(Buffer.from(source), { density: 288 })
    .trim({ threshold: 1 })
    .png()
    .toBuffer();
  const inner = Math.round(size * fill);
  const layer = await sharp(tight)
    .resize(inner, inner, { fit: "contain", kernel: "lanczos3", background: TRANSPARENT })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: TRANSPARENT } })
    .composite([{ input: layer, gravity: "center" }])
    .png()
    .toBuffer();
}

async function circleMask(png, size) {
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`,
  );
  return sharp(png).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

function writeAsset(file, data) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
}

for (const [density, scale] of DENSITIES) {
  const mipmap = path.join(res, `mipmap-${density}`);
  const drawable = path.join(res, `drawable-${density}`);
  mkdirSync(mipmap, { recursive: true });
  mkdirSync(drawable, { recursive: true });

  // Лаунчер до API 26 — готовая картинка, маску не накладывают.
  const legacy = Math.round(48 * scale);
  writeAsset(path.join(mipmap, "ic_launcher.png"), await raster(ICON_ROUNDED, legacy));
  writeAsset(
    path.join(mipmap, "ic_launcher_round.png"),
    await circleMask(await raster(ICON_ROUND, legacy), legacy),
  );

  // Адаптивная иконка: 108dp холст, знак внутри круга безопасной зоны.
  const adaptive = Math.round(108 * scale);
  writeAsset(path.join(mipmap, "ic_launcher_foreground.png"), await centeredGlyph(adaptive, ADAPTIVE_FILL));
  writeAsset(
    path.join(mipmap, "ic_launcher_monochrome.png"),
    await centeredGlyph(adaptive, ADAPTIVE_FILL, GLYPH_MONO),
  );

  // Сплэш: 128dp для layer-list (API < 31), 288dp для системного (API 31+).
  writeAsset(path.join(drawable, "splash_logo.png"), await centeredGlyph(Math.round(128 * scale), 0.78));
  writeAsset(path.join(drawable, "splash_icon.png"), await centeredGlyph(Math.round(288 * scale), 0.55));
}

// Старые растровые сплэши конфликтуют с drawable/splash.xml по имени ресурса.
const staleSplash = [
  path.join(res, "drawable", "splash.png"),
  ...DENSITIES.flatMap(([density]) => [
    path.join(res, `drawable-port-${density}`, "splash.png"),
    path.join(res, `drawable-land-${density}`, "splash.png"),
  ]),
];
let removed = 0;
for (const file of staleSplash) {
  if (existsSync(file)) {
    rmSync(file);
    removed += 1;
  }
}
if (removed > 0) console.log(`[assets] старых splash.png удалено: ${removed}`);

// --- PWA-иконки -------------------------------------------------------------

writeAsset(path.join(publicIcons, "icon-192.png"), await raster(ICON_ANY, 192));
writeAsset(path.join(publicIcons, "icon-512.png"), await raster(ICON_ANY, 512));
writeAsset(path.join(publicIcons, "maskable-512.png"), await raster(ICON_MASKABLE, 512));
writeAsset(path.join(publicIcons, "apple-touch-icon.png"), await raster(ICON_ANY, 180));

// --- XML-обвязка ------------------------------------------------------------

const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;

writeAsset(path.join(res, "mipmap-anydpi-v26", "ic_launcher.xml"), adaptiveXml);
writeAsset(path.join(res, "mipmap-anydpi-v26", "ic_launcher_round.xml"), adaptiveXml);

writeAsset(
  path.join(res, "drawable", "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<!-- Фон адаптивной иконки: тот же градиент, что у значка в лаунчере. -->
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:type="linear"
        android:angle="270"
        android:startColor="${BG_TOP}"
        android:centerColor="${BG_MID}"
        android:endColor="${BG_BOTTOM}" />
</shape>
`,
);

writeAsset(
  path.join(res, "values", "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BG_MID}</color>
</resources>
`,
);

// colors.xml может содержать ручные цвета — трогаем только свою строку.
const colorsFile = path.join(res, "values", "colors.xml");
const splashColor = `<color name="splash_background">${BG_TOP}</color>`;
if (existsSync(colorsFile)) {
  const xml = readFileSync(colorsFile, "utf8");
  const next = /<color name="splash_background">[^<]*<\/color>/.test(xml)
    ? xml.replace(/<color name="splash_background">[^<]*<\/color>/, splashColor)
    : xml.replace("</resources>", `    ${splashColor}\n</resources>`);
  writeAsset(colorsFile, next);
} else {
  writeAsset(
    colorsFile,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    ${splashColor}\n</resources>\n`,
  );
}

writeAsset(
  path.join(res, "drawable", "splash.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<!-- Фон окна до отрисовки WebView: градиент во весь экран + знак по центру.
     Растровый splash.png растягивался на любой экран и мылил логотип. -->
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <shape android:shape="rectangle">
            <gradient
                android:type="linear"
                android:angle="270"
                android:startColor="${BG_TOP}"
                android:centerColor="${BG_MID}"
                android:endColor="${BG_BOTTOM}" />
        </shape>
    </item>
    <item android:gravity="center">
        <bitmap android:gravity="center" android:src="@drawable/splash_logo" />
    </item>
</layer-list>
`,
);

console.log("[assets] иконки лаунчера, adaptive foreground, monochrome, сплэш и PWA обновлены");
