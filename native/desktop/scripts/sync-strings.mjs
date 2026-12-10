#!/usr/bin/env node
/**
 * Строки виджетов для Windows-приложения. Источники — те же, что у Android:
 * 1. lib/i18n/messages/<lang>.ts — общий словарь приложения (условия, метрики,
 *    румбы, восход/закат, фазы луны) во всех шести языках;
 * 2. res/values<lang>/strings_widgets.xml — подписи, которые есть только у
 *    виджетов (en/ru/uk);
 * 3. EXTRA ниже — перевод тех подписей для pl/de/es (на Android там английский,
 *    на десктопе язык должен совпадать с выбранным).
 *
 * Запуск: node native/desktop/scripts/sync-strings.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const root = path.resolve(here, "..", "..", "..");
const resDir = path.join(root, "android", "app", "src", "main", "res");
const messagesDir = path.join(root, "lib", "i18n", "messages");
const outFile = path.join(here, "..", "renderer", "i18n.json");

const LANGS = ["en", "ru", "uk", "pl", "de", "es"];

/** Какие ключи словаря приложения нужны виджетам. */
const APP_PREFIXES = [
  "cond.",
  "metric.",
  "uv.",
  "dir.",
  "sun.",
  "moon.phase.",
  "week.warmest",
  "week.coldest",
  "hero.feels",
  "common.today",
  "common.tomorrow",
  "common.noData",
  "common.loading",
  "hourly.dry",
];

/** %1$s / %2$d -> {0} / {1}; %% -> %. */
function toJsFormat(value) {
  return value
    .replace(/%%/g, "\u0000")
    .replace(/%(\d)\$([sd])/g, (_, index) => `{${Number(index) - 1}}`)
    .replace(/\u0000/g, "%")
    .replace(/\\'/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\\n/g, "\n");
}

function parseXml(xml) {
  const map = {};
  const re = /<string name="([^"]+)">([\s\S]*?)<\/string>/g;
  let match;
  while ((match = re.exec(xml)) !== null) map[match[1]] = toJsFormat(match[2]);
  return map;
}

function read(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function parseMessages(source) {
  const map = {};
  const re = /^\s*"([a-zA-Z][\w.-]*)":\s*"((?:[^"\\]|\\.)*)"/gm;
  let match;
  while ((match = re.exec(source)) !== null) map[match[1]] = toJsFormat(match[2]);
  return map;
}

const EXTRA = {
  pl: {
    "w_name_1": "Teraz",
    "w_name_2": "Zegar i data",
    "w_name_3": "7 dni",
    "w_name_4": "Godzinowo",
    "w_name_5": "Szczegóły",
    "w_name_6": "Wschód i zachód",
    "w_name_7": "Księżyc",
    "w_name_8": "Opady",
    "w_name_9": "Mini-pasek",
    "w_name_10": "Dzień szczegółowo",
    "w_name_11": "Termometr tygodnia",
    "w_name_12": "Zegar analogowy",
    "w_name_13": "Indeks UV",
    "w_name_14": "Wiatr",
    "w_name_15": "Noc",
    "w_week": "Tydzień",
    "w_night": "Noc",
    "w_clock": "Zegar",
    "w_coldest": "najzimniejszy",
    "w_warmer": "cieplej od {0}",
    "w_even": "równy tydzień",
    "w_dawn": "świt",
    "w_phase_line": "{0} · {1}%",
    "w_until_hm": "{0} godz. {1}",
    "w_until_morning": "do rana",
    "w_until_evening": "do wieczora",
    "w_wind_line": "wiatr {0}",
    "w_peak_day": "maks. {0}",
    "w_uv_hint_low": "ochrona niepotrzebna",
    "w_uv_hint_moderate": "SPF 30",
    "w_uv_hint_high": "cień, SPF 50",
    "w_uv_hint_very_high": "unikaj południa",
    "w_uv_hint_extreme": "zostań w domu",
    "w_unit_ms": "m/s",
    "w_unit_kmh": "km/h",
    "w_unit_mph": "mph",
    "w_from_n": "z północy",
    "w_from_ne": "z północnego wschodu",
    "w_from_e": "ze wschodu",
    "w_from_se": "z południowego wschodu",
    "w_from_s": "z południa",
    "w_from_sw": "z południowego zachodu",
    "w_from_w": "z zachodu",
    "w_from_nw": "z północnego zachodu",
    "w_kind_rain": "deszcz",
    "w_kind_snow": "śnieg",
    "w_kind_sleet": "deszcz ze śniegiem",
    "w_int_light": "słaby",
    "w_int_moderate": "umiarkowany",
    "w_int_heavy": "silny",
    "w_precipitation": "Opady",
    "w_per_day": "na dobę",
    "w_dry": "Bez opadów",
    "w_hours": "godz.",
    "w_minutes": "min",
    "w_illuminated": "oświetlenie {0}%",
    "w_next_full": "pełnia za {0} dni",
    "w_next_new": "nów za {0} dni",
    "w_moon": "Księżyc",
    "w_today": "Dziś",
    "w_tomorrow": "Jutro",
    "w_uv": "UV",
    "w_humidity": "Wilgotność",
    "w_pressure": "Ciśnienie",
    "w_visibility": "Widoczność",
    "w_clouds": "Zachmurzenie",
    "w_sunrise": "Wschód",
    "w_sunset": "Zachód",
    "w_daylight": "Dzień",
    "w_rain": "Deszcz",
    "w_wind": "Wiatr",
    "w_gust": "Porywy",
    "w_dew": "Punkt rosy",
    "w_now": "teraz",
    "w_updated": "Zaktualizowano {0}",
    "w_no_data": "Otwórz aplikację, aby pobrać prognozę",
    "w_peak": "szczyt {0}% o {1}",
    "w_feels": "Odczuwalna {0}",
    "w_press_high": "Wysokie",
    "w_press_normal": "Norma",
    "w_press_low": "Niskie",
    "w_uv_low": "Niski",
    "w_uv_moderate": "Umiarkowany",
    "w_uv_high": "Wysoki",
    "w_uv_very_high": "Bardzo wysoki",
    "w_uv_extreme": "Ekstremalny",
  },
  de: {
    "w_name_1": "Jetzt",
    "w_name_2": "Uhr & Datum",
    "w_name_3": "7 Tage",
    "w_name_4": "Stündlich",
    "w_name_5": "Details",
    "w_name_6": "Auf- & Untergang",
    "w_name_7": "Mond",
    "w_name_8": "Niederschlag",
    "w_name_9": "Minileiste",
    "w_name_10": "Tag im Detail",
    "w_name_11": "Wochen-Thermometer",
    "w_name_12": "Analoguhr",
    "w_name_13": "UV-Index",
    "w_name_14": "Wind",
    "w_name_15": "Nacht",
    "w_week": "Woche",
    "w_night": "Nacht",
    "w_clock": "Uhr",
    "w_coldest": "kältester",
    "w_warmer": "wärmer ab {0}",
    "w_even": "gleichmäßige Woche",
    "w_dawn": "Morgendämmerung",
    "w_phase_line": "{0} · {1}%",
    "w_until_hm": "{0} Std. {1}",
    "w_until_morning": "bis zum Morgen",
    "w_until_evening": "bis zum Abend",
    "w_wind_line": "Wind {0}",
    "w_peak_day": "max. {0}",
    "w_uv_hint_low": "kein Schutz nötig",
    "w_uv_hint_moderate": "SPF 30",
    "w_uv_hint_high": "Schatten, SPF 50",
    "w_uv_hint_very_high": "Mittagssonne meiden",
    "w_uv_hint_extreme": "drinnen bleiben",
    "w_unit_ms": "m/s",
    "w_unit_kmh": "km/h",
    "w_unit_mph": "mph",
    "w_from_n": "aus Norden",
    "w_from_ne": "aus Nordosten",
    "w_from_e": "aus Osten",
    "w_from_se": "aus Südosten",
    "w_from_s": "aus Süden",
    "w_from_sw": "aus Südwesten",
    "w_from_w": "aus Westen",
    "w_from_nw": "aus Nordwesten",
    "w_kind_rain": "Regen",
    "w_kind_snow": "Schnee",
    "w_kind_sleet": "Schneeregen",
    "w_int_light": "leicht",
    "w_int_moderate": "mäßig",
    "w_int_heavy": "stark",
    "w_precipitation": "Niederschlag",
    "w_per_day": "pro Tag",
    "w_dry": "Trocken",
    "w_hours": "Std.",
    "w_minutes": "Min.",
    "w_illuminated": "{0}% beleuchtet",
    "w_next_full": "Vollmond in {0} Tg.",
    "w_next_new": "Neumond in {0} Tg.",
    "w_moon": "Mond",
    "w_today": "Heute",
    "w_tomorrow": "Morgen",
    "w_uv": "UV",
    "w_humidity": "Luftfeuchte",
    "w_pressure": "Luftdruck",
    "w_visibility": "Sichtweite",
    "w_clouds": "Bewölkung",
    "w_sunrise": "Aufgang",
    "w_sunset": "Untergang",
    "w_daylight": "Tageslicht",
    "w_rain": "Regen",
    "w_wind": "Wind",
    "w_gust": "Böen",
    "w_dew": "Taupunkt",
    "w_now": "jetzt",
    "w_updated": "Aktualisiert {0}",
    "w_no_data": "App öffnen, um die Vorhersage zu laden",
    "w_peak": "Spitze {0}% um {1}",
    "w_feels": "Gefühlt {0}",
    "w_press_high": "Hoch",
    "w_press_normal": "Normal",
    "w_press_low": "Tief",
    "w_uv_low": "Niedrig",
    "w_uv_moderate": "Mäßig",
    "w_uv_high": "Hoch",
    "w_uv_very_high": "Sehr hoch",
    "w_uv_extreme": "Extrem",
  },
  es: {
    "w_name_1": "Ahora",
    "w_name_2": "Reloj y fecha",
    "w_name_3": "7 días",
    "w_name_4": "Por horas",
    "w_name_5": "Detalles",
    "w_name_6": "Salida y puesta",
    "w_name_7": "Luna",
    "w_name_8": "Precipitación",
    "w_name_9": "Mini franja",
    "w_name_10": "Día en detalle",
    "w_name_11": "Termómetro semanal",
    "w_name_12": "Reloj analógico",
    "w_name_13": "Índice UV",
    "w_name_14": "Viento",
    "w_name_15": "Noche",
    "w_week": "Semana",
    "w_night": "Noche",
    "w_clock": "Reloj",
    "w_coldest": "más frío",
    "w_warmer": "más cálido desde {0}",
    "w_even": "semana estable",
    "w_dawn": "amanecer",
    "w_phase_line": "{0} · {1}%",
    "w_until_hm": "{0} h {1}",
    "w_until_morning": "hasta la mañana",
    "w_until_evening": "hasta la tarde",
    "w_wind_line": "viento {0}",
    "w_peak_day": "máx. {0}",
    "w_uv_hint_low": "sin protección",
    "w_uv_hint_moderate": "SPF 30",
    "w_uv_hint_high": "sombra, SPF 50",
    "w_uv_hint_very_high": "evita el mediodía",
    "w_uv_hint_extreme": "quédate dentro",
    "w_unit_ms": "m/s",
    "w_unit_kmh": "km/h",
    "w_unit_mph": "mph",
    "w_from_n": "del norte",
    "w_from_ne": "del noreste",
    "w_from_e": "del este",
    "w_from_se": "del sureste",
    "w_from_s": "del sur",
    "w_from_sw": "del suroeste",
    "w_from_w": "del oeste",
    "w_from_nw": "del noroeste",
    "w_kind_rain": "lluvia",
    "w_kind_snow": "nieve",
    "w_kind_sleet": "aguanieve",
    "w_int_light": "ligera",
    "w_int_moderate": "moderada",
    "w_int_heavy": "fuerte",
    "w_precipitation": "Precipitación",
    "w_per_day": "al día",
    "w_dry": "Sin lluvia",
    "w_hours": "h",
    "w_minutes": "min",
    "w_illuminated": "iluminada {0}%",
    "w_next_full": "luna llena en {0} d",
    "w_next_new": "luna nueva en {0} d",
    "w_moon": "Luna",
    "w_today": "Hoy",
    "w_tomorrow": "Mañana",
    "w_uv": "UV",
    "w_humidity": "Humedad",
    "w_pressure": "Presión",
    "w_visibility": "Visibilidad",
    "w_clouds": "Nubosidad",
    "w_sunrise": "Amanecer",
    "w_sunset": "Atardecer",
    "w_daylight": "Luz diurna",
    "w_rain": "Lluvia",
    "w_wind": "Viento",
    "w_gust": "Rachas",
    "w_dew": "Punto de rocío",
    "w_now": "ahora",
    "w_updated": "Actualizado {0}",
    "w_no_data": "Abre la app para cargar el pronóstico",
    "w_peak": "pico {0}% a las {1}",
    "w_feels": "Sensación {0}",
    "w_press_high": "Alta",
    "w_press_normal": "Normal",
    "w_press_low": "Baja",
    "w_uv_low": "Bajo",
    "w_uv_moderate": "Moderado",
    "w_uv_high": "Alto",
    "w_uv_very_high": "Muy alto",
    "w_uv_extreme": "Extremo",
  },
};

const bundle = {};
for (const lang of LANGS) {
  const dir = lang === "en" ? path.join(resDir, "values") : path.join(resDir, `values-${lang}`);
  const widgetStrings = parseXml(read(path.join(dir, "strings_widgets.xml")));
  const androidConditions = parseXml(read(path.join(dir, "widgets_conditions.xml")));

  const app = parseMessages(read(path.join(messagesDir, `${lang}.ts`)));
  const picked = {};
  for (const [key, value] of Object.entries(app)) {
    if (APP_PREFIXES.some((prefix) => key.startsWith(prefix))) picked[key] = value;
  }

  bundle[lang] = {
    ...picked,
    ...androidConditions,
    ...widgetStrings,
    ...(EXTRA[lang] || {}),
  };
  console.log(`[i18n] ${lang}: ${Object.keys(bundle[lang]).length} строк`);
}

mkdirSync(path.dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify(bundle, null, 1)}\n`, "utf8");
console.log(`[i18n] записано: ${path.relative(root, outFile)}`);
