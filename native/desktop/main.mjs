/**
 * Pohoda — Windows-приложение: окно приложения + виджеты на рабочем столе.
 *
 * Устроено так:
 *  - окно приложения раздаётся локальным сервером с `web-out` (статический
 *    экспорт Next.js), поэтому приложение работает без интернета для разметки;
 *  - каждый виджет — отдельное прозрачное безрамочное окно с тем же дизайном,
 *    что и виджеты Android (14 утверждённых вариантов);
 *  - данные тянет только main-процесс (Open-Meteo, параметры 1-в-1 с Android),
 *    окна получают готовый снимок через IPC — один запрос на город на всех;
 *  - настройки виджетов и раскладка лежат в userData/pohoda-widgets.json.
 */
import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell, screen } from "electron";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;
const webRoot = isDev
  ? path.resolve(here, "..", "..", "out")
  : path.join(process.resourcesPath, "web-out");

/** Базовые размеры виджетов (px, как в превью Android, пересчитано на десктоп). */
const BASE_SIZE = {
  1: [224, 224],
  2: [224, 224],
  3: [360, 172],
  4: [360, 172],
  5: [360, 172],
  7: [224, 224],
  8: [360, 196],
  9: [372, 104],
  10: [372, 372],
  11: [360, 196],
  12: [224, 224],
  13: [232, 120],
  14: [216, 112],
  15: [360, 172],
};

const KINDS = Object.keys(BASE_SIZE).map(Number);
const REFRESH_MS = 10 * 60 * 1000;

/* ------------------------------------------------------------------ состояние */

const defaultState = () => ({
  version: 1,
  global: {
    locale: "",
    theme: "midnight",
    temp: "c",
    wind: "kmh",
    pressure: "hpa",
    precip: "mm",
    followApp: true,
    autostart: false,
    startHidden: false,
    widgetsVisible: true,
    refreshMin: 10,
    place: null,
  },
  widgets: [],
});

let state = defaultState();
let prefsFile = "";
let tray = null;
let appWin = null;
let manageWin = null;
const widgetWindows = new Map(); // id -> BrowserWindow
const snapshots = new Map(); // ключ города -> { at, data }

/* ------------------------------------------------------------------ настройки */

async function loadState() {
  prefsFile = path.join(app.getPath("userData"), "pohoda-widgets.json");
  try {
    const raw = await readFile(prefsFile, "utf8");
    const parsed = JSON.parse(raw);
    state = { ...defaultState(), ...parsed, global: { ...defaultState().global, ...parsed.global } };
  } catch {
    state = defaultState();
  }
  state.widgets = (state.widgets || []).filter((w) => KINDS.includes(Number(w.kind)));
}

let saveTimer = null;
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await mkdir(path.dirname(prefsFile), { recursive: true });
      await writeFile(prefsFile, `${JSON.stringify(state, null, 1)}\n`, "utf8");
    } catch (error) {
      console.error("save state", error);
    }
  }, 200);
}

/* ------------------------------------------------------------------ погода */

function placeKey(place) {
  return `${place.lat.toFixed(3)},${place.lon.toFixed(3)}`;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function dewPoint(temp, humidity) {
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * temp) / (b + temp) + Math.log(Math.max(1, humidity) / 100);
  return (b * alpha) / (a - alpha);
}

const num = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** Тот же набор полей и та же нормализация, что у Android-виджетов. */
async function fetchSnapshot(place) {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly: "temperature_2m,precipitation_probability,precipitation,weather_code,is_day,uv_index",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant",
    timezone: "auto",
    forecast_days: "7",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    headers: { "user-agent": "PohodaWidget/1.0 (Windows)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json();

  const current = payload.current ?? {};
  const hourly = payload.hourly ?? {};
  const daily = payload.daily ?? {};
  const nowLocal = String(current.time ?? "");

  let start = 0;
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  if (nowLocal.length >= 13) {
    const key = nowLocal.slice(0, 13);
    const index = times.findIndex((time) => String(time).startsWith(key));
    if (index >= 0) start = index;
  }

  const at = (name, index) => {
    const list = hourly[name];
    return Array.isArray(list) ? num(list[index]) : null;
  };
  const dailyAt = (name, index) => {
    const list = daily[name];
    return Array.isArray(list) ? list[index] : null;
  };

  const humidity = num(current.relative_humidity_2m);
  const temp = num(current.temperature_2m) ?? 0;

  const now = {
    time: nowLocal,
    temp: round1(temp),
    feels: num(current.apparent_temperature),
    code: Number(current.weather_code ?? 0),
    day: Number(current.is_day ?? 1) === 1,
    hum: humidity,
    press: num(current.pressure_msl),
    wind: num(current.wind_speed_10m),
    gust: num(current.wind_gusts_10m),
    dir: num(current.wind_direction_10m),
    precip: num(current.precipitation),
    cloud: num(current.cloud_cover),
    uv: at("uv_index", start),
    dew: humidity === null ? null : round1(dewPoint(temp, humidity)),
  };

  const hours = [];
  for (let i = start; i < times.length && hours.length < 24; i += 1) {
    hours.push({
      t: times[i],
      temp: round1(at("temperature_2m", i) ?? 0),
      code: Math.round(at("weather_code", i) ?? 0),
      pop: at("precipitation_probability", i) ?? -1,
      precip: at("precipitation", i) ?? 0,
      day: (at("is_day", i) ?? 1) === 1,
    });
  }

  const days = [];
  const dayTimes = Array.isArray(daily.time) ? daily.time : [];
  for (let i = 0; i < dayTimes.length && days.length < 7; i += 1) {
    days.push({
      d: dayTimes[i],
      code: Math.round(num(dailyAt("weather_code", i)) ?? 0),
      max: round1(num(dailyAt("temperature_2m_max", i)) ?? 0),
      min: round1(num(dailyAt("temperature_2m_min", i)) ?? 0),
      pop: num(dailyAt("precipitation_probability_max", i)) ?? -1,
      precip: num(dailyAt("precipitation_sum", i)) ?? 0,
      sunrise: dailyAt("sunrise", i) ?? "",
      sunset: dailyAt("sunset", i) ?? "",
      uv: num(dailyAt("uv_index_max", i)),
      wind: num(dailyAt("wind_speed_10m_max", i)),
      gust: num(dailyAt("wind_gusts_10m_max", i)),
      dir: num(dailyAt("wind_direction_10m_dominant", i)),
    });
  }

  return {
    v: 1,
    place: {
      name: place.name || "",
      admin: place.admin1 || "",
      country: place.country || "",
      lat: place.lat,
      lon: place.lon,
    },
    tz: payload.timezone || "UTC",
    offset: Number(payload.utc_offset_seconds ?? 0),
    updated: Date.now(),
    now,
    hourly: hours,
    daily: days,
  };
}

async function snapshotFor(place) {
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return null;
  const key = placeKey(place);
  const cached = snapshots.get(key);
  const ttl = Math.max(5, Number(state.global.refreshMin) || 10) * 60 * 1000;
  if (cached && Date.now() - cached.at < ttl) return cached.data;
  try {
    const data = await fetchSnapshot(place);
    snapshots.set(key, { at: Date.now(), data });
    return data;
  } catch (error) {
    console.error("weather", key, String(error));
    return cached ? cached.data : null;
  }
}

/** Снимок для виджета: город свой, если задан, иначе общий. */
function placeOf(widget) {
  if (widget.place && Number.isFinite(widget.place.lat)) return widget.place;
  return state.global.place;
}

function displayState() {
  return {
    global: state.global,
    widgets: state.widgets.map((widget) => ({
      id: widget.id,
      kind: widget.kind,
      scale: widget.scale ?? 1,
      opacity: widget.opacity ?? 1,
      alwaysOnTop: !!widget.alwaysOnTop,
      locked: !!widget.locked,
      place: placeOf(widget),
      visible: widget.visible !== false,
    })),
  };
}

function broadcastState() {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send("pohoda:state", displayState());
  }
  updateTrayMenu();
}

async function pushData(widgetId) {
  const widget = state.widgets.find((item) => item.id === widgetId);
  const win = widgetWindows.get(widgetId);
  if (!widget || !win) return;
  const data = await snapshotFor(placeOf(widget));
  if (!win.isDestroyed()) {
    win.webContents.send("pohoda:data", { id: widgetId, data, units: units(), locale: state.global.locale });
  }
}

function units() {
  return {
    temp: state.global.temp || "c",
    wind: state.global.wind || "kmh",
    pressure: state.global.pressure || "hpa",
    precip: state.global.precip || "mm",
    locale: state.global.locale || "en",
    theme: state.global.theme || "midnight",
  };
}

async function broadcastData() {
  for (const widget of state.widgets) {
    if (widget.visible === false) continue;
    const win = widgetWindows.get(widget.id);
    if (!win) continue;
    const data = await snapshotFor(placeOf(widget));
    win.webContents.send("pohoda:data", { id: widget.id, data, units: units() });
  }
  if (manageWin && !manageWin.isDestroyed()) {
    const preview = await snapshotFor(state.global.place);
    manageWin.webContents.send("pohoda:preview", { data: preview, units: units() });
  }
}

/* ------------------------------------------------------------------ окна */

function createAppWindow() {
  if (appWin && !appWin.isDestroyed()) {
    appWin.show();
    appWin.focus();
    return appWin;
  }
  appWin = new BrowserWindow({
    width: 1180,
    height: 880,
    minWidth: 900,
    minHeight: 640,
    show: false,
    backgroundColor: "#070c18",
    title: "Pohoda",
    autoHideMenuBar: true,
    icon: path.join(here, "build", "icon.png"),
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  appWin.setMenuBarVisibility(false);
  appWin.once("ready-to-show", () => {
    if (!state.global.startHidden) appWin.show();
  });
  appWin.on("close", (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      appWin.hide();
    }
  });
  appWin.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  appWin.loadURL(`${origin}/`);
  appWin.webContents.on("did-finish-load", () => {
    setTimeout(syncFromApp, 1200);
  });
  return appWin;
}

function createManageWindow() {
  if (manageWin && !manageWin.isDestroyed()) {
    manageWin.show();
    manageWin.focus();
    return manageWin;
  }
  manageWin = new BrowserWindow({
    width: 1080,
    height: 780,
    minWidth: 820,
    minHeight: 560,
    show: false,
    title: "Pohoda — виджеты",
    backgroundColor: "#0a0f1a",
    autoHideMenuBar: true,
    icon: path.join(here, "build", "icon.png"),
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  manageWin.setMenuBarVisibility(false);
  manageWin.once("ready-to-show", () => manageWin.show());
  manageWin.loadFile(path.join(here, "widget", "manage.html"));
  manageWin.on("closed", () => {
    manageWin = null;
  });
  return manageWin;
}

function clampToScreen(bounds, width, height) {
  const area = screen.getDisplayNearestPoint({
    x: Math.round(bounds?.x ?? 100),
    y: Math.round(bounds?.y ?? 100),
  }).workArea;
  const x = Math.min(Math.max(bounds?.x ?? area.x + 40, area.x - width + 80), area.x + area.width - 80);
  const y = Math.min(Math.max(bounds?.y ?? area.y + 40, area.y), area.y + area.height - 40);
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function targetSize(widget) {
  const base = BASE_SIZE[widget.kind] || [224, 224];
  const scale = Math.min(2, Math.max(0.7, Number(widget.scale) || 1));
  return [Math.round(base[0] * scale), Math.round(base[1] * scale)];
}

function createWidgetWindow(widget) {
  if (widgetWindows.has(widget.id)) {
    const existing = widgetWindows.get(widget.id);
    if (!existing.isDestroyed()) return existing;
    widgetWindows.delete(widget.id);
  }
  const [width, height] = targetSize(widget);
  const bounds = clampToScreen(widget.bounds, width, height);
  const win = new BrowserWindow({
    ...bounds,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    roundedCorners: false,
    title: "Pohoda",
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win.setAlwaysOnTop(!!widget.alwaysOnTop);
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  win.setOpacity(Math.min(1, Math.max(0.35, Number(widget.opacity) || 1)));
  win.loadFile(path.join(here, "widget", "widget.html"), {
    query: { id: widget.id, kind: String(widget.kind) },
  });
  win.once("ready-to-show", () => {
    if (state.global.widgetsVisible && widget.visible !== false) win.showInactive();
  });
  win.on("moved", () => {
    if (widget.locked) return;
    const [x, y] = win.getPosition();
    widget.bounds = { x, y };
    saveState();
  });
  win.on("closed", () => widgetWindows.delete(widget.id));
  widgetWindows.set(widget.id, win);
  pushData(widget.id);
  return win;
}

function destroyWidgetWindow(id) {
  const win = widgetWindows.get(id);
  if (win && !win.isDestroyed()) win.destroy();
  widgetWindows.delete(id);
}

function applyWidgetVisibility() {
  for (const widget of state.widgets) {
    const win = widgetWindows.get(widget.id);
    if (!win || win.isDestroyed()) continue;
    const visible = state.global.widgetsVisible && widget.visible !== false;
    if (visible && !win.isVisible()) win.showInactive();
    if (!visible && win.isVisible()) win.hide();
  }
}

function resizeWidget(id) {
  const widget = state.widgets.find((item) => item.id === id);
  const win = widgetWindows.get(id);
  if (!widget || !win || win.isDestroyed()) return;
  const [width, height] = targetSize(widget);
  const bounds = clampToScreen(widget.bounds, width, height);
  win.setBounds(bounds);
}

/* --------------------------------------------------------------- префы приложения */

/** Читает prefs приложения из localStorage, чтобы виджеты жили в том же городе. */
async function syncFromApp() {
  if (!state.global.followApp) return;
  if (!appWin || appWin.isDestroyed()) return;
  let raw = null;
  try {
    raw = await appWin.webContents.executeJavaScript(
      "localStorage.getItem('pohoda.prefs.v1')",
      true,
    );
  } catch {
    return;
  }
  if (!raw) return;
  let prefs = null;
  try {
    prefs = JSON.parse(raw);
  } catch {
    return;
  }
  const place = prefs?.place;
  if (place && Number.isFinite(place.lat) && Number.isFinite(place.lon) && place.name) {
    const changed =
      !state.global.place ||
      placeKey(state.global.place) !== placeKey(place) ||
      state.global.place.name !== place.name;
    state.global.place = {
      id: place.id,
      name: place.name,
      admin1: place.admin1,
      country: place.country,
      countryCode: place.countryCode,
      lat: place.lat,
      lon: place.lon,
      timezone: place.timezone,
    };
    if (changed) {
      broadcastData();
    }
  }
  if (typeof prefs.locale === "string" && prefs.locale) state.global.locale = prefs.locale;
  if (typeof prefs.theme === "string" && prefs.theme) state.global.theme = prefs.theme;
  if (prefs.temperature === "f" || prefs.temperature === "c") state.global.temp = prefs.temperature;
  if (prefs.wind === "kmh" || prefs.wind === "ms" || prefs.wind === "mph") state.global.wind = prefs.wind;
  if (prefs.pressure === "hpa" || prefs.pressure === "mmhg" || prefs.pressure === "inhg") {
    state.global.pressure = prefs.pressure;
  }
  if (prefs.precipitation === "mm" || prefs.precipitation === "in") {
    state.global.precip = prefs.precipitation;
  }
  saveState();
  broadcastState();
  broadcastData();
}

/* ------------------------------------------------------------------ трей */

function trayImage() {
  const iconPath = path.join(here, "build", "icon.png");
  if (existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  }
  return nativeImage.createEmpty();
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: "Открыть Pohoda", click: () => createAppWindow() },
    { label: "Виджеты…", click: () => createManageWindow() },
    { type: "separator" },
    {
      label: "Показывать виджеты",
      type: "checkbox",
      checked: state.global.widgetsVisible !== false,
      click: (item) => {
        state.global.widgetsVisible = item.checked;
        saveState();
        applyWidgetVisibility();
        broadcastState();
      },
    },
    {
      label: "Запускать с Windows",
      type: "checkbox",
      checked: !!state.global.autostart,
      click: (item) => {
        state.global.autostart = item.checked;
        applyAutostart();
        saveState();
        broadcastState();
      },
    },
    { label: "Виджеты на рабочем столе", enabled: false },
    { type: "separator" },
    {
      label: "Выход",
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function updateTrayMenu() {
  if (tray && !tray.isDestroyed()) tray.setContextMenu(buildTrayMenu());
}

function createTray() {
  tray = new Tray(trayImage());
  tray.setToolTip("Pohoda — погода и виджеты");
  tray.setContextMenu(buildTrayMenu());
  tray.on("double-click", () => createAppWindow());
}

function applyAutostart() {
  if (isDev) return;
  try {
    app.setLoginItemSettings({
      openAtLogin: !!state.global.autostart,
      args: state.global.startHidden ? ["--hidden"] : [],
    });
  } catch (error) {
    console.error("autostart", error);
  }
}

/* ------------------------------------------------------------------ статика */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

let origin = "";

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url ?? "/", "http://127.0.0.1");
        let filePath = path.join(webRoot, decodeURIComponent(url.pathname));
        if (!filePath.startsWith(webRoot)) {
          res.writeHead(403).end("forbidden");
          return;
        }
        let body = null;
        try {
          body = await readFile(filePath);
        } catch {
          const nested = path.join(filePath.replace(/[\\/]$/, ""), "index.html");
          try {
            body = await readFile(nested);
            filePath = nested;
          } catch {
            body = null;
          }
        }
        if (!body) {
          try {
            body = await readFile(path.join(webRoot, "404.html"));
            res.writeHead(404, { "content-type": MIME[".html"] }).end(body);
          } catch {
            res.writeHead(404, { "content-type": "text/plain" }).end("not found");
          }
          return;
        }
        res.writeHead(200, {
          "content-type": MIME[path.extname(filePath).toLowerCase()] ?? "application/octet-stream",
          "cache-control": filePath.includes("_next") ? "public, max-age=3600" : "no-cache",
        });
        res.end(body);
      } catch (error) {
        console.error("server", error);
        res.writeHead(500).end("error");
      }
    });
    // Фиксированный порт: localStorage приложения привязан к origin, и при
    // случайном порту настройки (город, тема) терялись бы при каждом запуске.
    const preferred = 47821;
    server.on("error", (error) => {
      if (error && error.code === "EADDRINUSE") server.listen(0, "127.0.0.1");
      else console.error("server", error);
    });
    server.on("listening", () => {
      origin = `http://127.0.0.1:${server.address().port}`;
      resolve(origin);
    });
    server.listen(preferred, "127.0.0.1");

    app.on("will-quit", () => server.close());
  });
}

/* ------------------------------------------------------------------ IPC */

let assetsCache = null;

async function loadAssets() {
  if (assetsCache) return assetsCache;
  const readJson = async (file, fallback) => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {
      return fallback;
    }
  };
  let icons = "";
  try {
    icons = await readFile(path.join(here, "widget", "icons.svg"), "utf8");
  } catch {
    icons = "";
  }
  assetsCache = {
    i18n: await readJson(path.join(here, "renderer", "i18n.json"), {}),
    themes: await readJson(path.join(here, "renderer", "themes.json"), {}),
    icons,
  };
  return assetsCache;
}

function showWidgetMenu(id) {
  const widget = state.widgets.find((item) => item.id === id);
  if (!widget) return;
  Menu.buildFromTemplate([
    { label: "Открыть Pohoda", click: () => createAppWindow() },
    { label: "Настройки виджетов…", click: () => createManageWindow() },
    { type: "separator" },
    {
      label: "Закрепить поверх окон",
      type: "checkbox",
      checked: !!widget.alwaysOnTop,
      click: (item) => updateWidget(id, { alwaysOnTop: item.checked }),
    },
    {
      label: "Заблокировать перемещение",
      type: "checkbox",
      checked: !!widget.locked,
      click: (item) => updateWidget(id, { locked: item.checked }),
    },
    {
      label: "Показывать",
      type: "checkbox",
      checked: widget.visible !== false,
      click: (item) => updateWidget(id, { visible: item.checked }),
    },
    { type: "separator" },
    {
      label: "Удалить виджет",
      click: () => removeWidget(id),
    },
  ]).popup();
}

async function updateWidget(id, patch) {
  const widget = state.widgets.find((item) => item.id === id);
  if (!widget) return;
  if (patch.scale !== undefined) widget.scale = Math.min(2, Math.max(0.7, Number(patch.scale) || 1));
  if (patch.opacity !== undefined) widget.opacity = Math.min(1, Math.max(0.35, Number(patch.opacity) || 1));
  if (patch.alwaysOnTop !== undefined) widget.alwaysOnTop = !!patch.alwaysOnTop;
  if (patch.locked !== undefined) widget.locked = !!patch.locked;
  if (patch.visible !== undefined) widget.visible = !!patch.visible;
  if (patch.place !== undefined) {
    widget.place = patch.place && Number.isFinite(patch.place.lat) ? patch.place : null;
  }
  saveState();
  const win = widgetWindows.get(id);
  if (win && !win.isDestroyed()) {
    win.setAlwaysOnTop(!!widget.alwaysOnTop);
    win.setOpacity(Math.min(1, Math.max(0.35, Number(widget.opacity) || 1)));
    if (patch.scale !== undefined || patch.place !== undefined) resizeWidget(id);
  }
  applyWidgetVisibility();
  await pushData(id);
  broadcastState();
}

function removeWidget(id) {
  state.widgets = state.widgets.filter((item) => item.id !== id);
  destroyWidgetWindow(id);
  saveState();
  broadcastState();
}

function handleIpc() {
  ipcMain.handle("pohoda:assets", () => loadAssets());

  ipcMain.handle("pohoda:state", () => displayState());

  ipcMain.handle("pohoda:init", async (event) => {
    const url = new URL(event.senderFrame.url);
    const id = url.searchParams.get("id") ?? "";
    const widget = state.widgets.find((item) => item.id === id);
    if (!widget) return null;
    const data = await snapshotFor(placeOf(widget));
    return {
      id: widget.id,
      kind: widget.kind,
      scale: widget.scale ?? 1,
      widget: displayState().widgets.find((item) => item.id === id),
      data,
      units: units(),
    };
  });

  ipcMain.handle("pohoda:preview", async () => {
    const data = await snapshotFor(state.global.place);
    return { data, units: units() };
  });

  ipcMain.handle("pohoda:add", async (_event, kind) => {
    if (!KINDS.includes(Number(kind))) return null;
    const id = `w${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
    const index = state.widgets.filter((item) => item.kind === Number(kind)).length;
    const [width, height] = targetSize({ kind: Number(kind), scale: 1 });
    const area = screen.getPrimaryDisplay().workArea;
    const widget = {
      id,
      kind: Number(kind),
      scale: 1,
      opacity: 1,
      alwaysOnTop: false,
      locked: false,
      visible: true,
      place: null,
      bounds: {
        x: area.x + area.width - width - 48,
        y: area.y + 48 + index * 28,
      },
    };
    state.widgets.push(widget);
    saveState();
    const win = createWidgetWindow(widget);
    if (state.global.widgetsVisible) win.showInactive();
    broadcastState();
    return displayState();
  });

  ipcMain.handle("pohoda:update", async (_event, id, patch) => {
    await updateWidget(id, patch || {});
    return displayState();
  });

  ipcMain.handle("pohoda:remove", (_event, id) => {
    removeWidget(id);
    return displayState();
  });

  ipcMain.handle("pohoda:global", (_event, patch) => {
    if (patch && typeof patch === "object") {
      const allowed = [
        "locale",
        "theme",
        "temp",
        "wind",
        "pressure",
        "precip",
        "followApp",
        "autostart",
        "startHidden",
        "widgetsVisible",
        "refreshMin",
        "place",
      ];
      for (const key of allowed) {
        if (patch[key] !== undefined) state.global[key] = patch[key];
      }
      if (patch.autostart !== undefined) applyAutostart();
      applyWidgetVisibility();
    }
    saveState();
    broadcastState();
    broadcastData();
    return displayState();
  });

  ipcMain.handle("pohoda:search", async (_event, query) => {
    const text = String(query ?? "").trim();
    if (text.length < 2) return [];
    const params = new URLSearchParams({
      name: text.slice(0, 100),
      count: "8",
      format: "json",
      language: state.global.locale || "en",
    });
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) return [];
      const payload = await response.json();
      return (payload.results ?? []).map((item) => ({
        id: `g:${item.id}`,
        name: item.name,
        admin1: item.admin1,
        country: item.country,
        countryCode: item.country_code,
        lat: item.latitude,
        lon: item.longitude,
        timezone: item.timezone,
      }));
    } catch {
      return [];
    }
  });

  ipcMain.on("pohoda:action", (event, type) => {
    const fromWidget = BrowserWindow.fromWebContents(event.sender);
    if (type === "alarm") {
      shell.openExternal("ms-clock:").catch(() => createAppWindow());
      return;
    }
    if (type === "calendar") {
      shell.openExternal("outlookcal:").catch(() => createAppWindow());
      return;
    }
    createAppWindow();
    if (fromWidget) fromWidget.blur();
  });

  ipcMain.on("pohoda:refresh", async () => {
    snapshots.clear();
    await broadcastData();
  });

  ipcMain.on("pohoda:open-app", () => createAppWindow());
  ipcMain.on("pohoda:open-manage", () => createManageWindow());
  ipcMain.on("pohoda:widget-menu", (_event, id) => showWidgetMenu(id));
}

/* ------------------------------------------------------------------ старт */

const single = app.requestSingleInstanceLock();
if (!single) {
  app.quit();
} else {
  app.on("second-instance", () => createAppWindow());

  app.whenReady().then(async () => {
    await loadState();
    handleIpc();
    await startServer();
    createTray();
    applyAutostart();
    for (const widget of state.widgets) createWidgetWindow(widget);
    createAppWindow();
    setInterval(broadcastData, Math.max(5, Number(state.global.refreshMin) || 10) * 60 * 1000);
    setInterval(() => {
      if (appWin && !appWin.isDestroyed() && appWin.isVisible()) syncFromApp();
    }, 60_000);
    broadcastData();
  });

  app.on("window-all-closed", () => {
    // Живём в трее: окна закрываются, приложение остаётся.
  });

  app.on("activate", () => createAppWindow());
}
