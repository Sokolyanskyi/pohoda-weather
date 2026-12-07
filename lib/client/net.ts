/**
 * Сетевой слой для APK: те же ответы, что отдавали серверные роуты Next.js,
 * только всё считается на телефоне и без сервера.
 *
 * Механика та же, что была в приложении на Vercel: запросы к бесплатным
 * провайдерам без ключей (Open-Meteo, MET Norway, BigDataCloud, Nominatim).
 * Отличается только транспорт — вместо `/api/*` вызывается код напрямую, а
 * ответы кешируются в localStorage, чтобы приложение открывалось без сети.
 *
 * Геолокационные сервисы Open-Meteo работают с любого источника, поэтому
 * ограничения браузера (CORS) здесь нет: в WebView запросы идут так же, как в
 * обычном нативном клиенте.
 */
import type { Place, Prefs, WeatherSnapshot } from "@/lib/types";
import { FORECAST_DAYS } from "@/lib/config";
import { loadHistory, type HistoryYear } from "@/lib/history";
import { clampCoordinates } from "@/lib/places";
import { isLocale } from "@/lib/i18n";
import { loadWeather } from "@/lib/weather";
import { isProviderId } from "@/lib/weather/providers";

/* ── утилиты ────────────────────────────────────────────────────────────── */

const CACHE_PREFIX = "pohoda.cache.v1.";

interface Cached<T> {
  at: number;
  value: T;
}
function readCache<T>(key: string, maxAgeMs: number): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached<T>;
    if (!parsed || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > maxAgeMs) return null;
    return parsed.value;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Место кончилось — кеш не критичен.
  }
}

export class NetworkError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "NetworkError";
    this.code = code;
  }
}

/** Сколько живёт кеш прогноза: после этого телефон снова идёт в сеть. */
const WEATHER_CACHE_MS = 30 * 60 * 1000;

/* ── прогноз ────────────────────────────────────────────────────────────── */

function weatherKey(place: Place, provider: string): string {
  return `weather.${provider}.${place.lat.toFixed(3)},${place.lon.toFixed(3)}`;
}

/**
 * Прогноз для места. Без сети отдаёт последний удачный ответ, пока он не
 * старше суток; иначе — ошибку «network».
 */
export async function fetchWeather(
  prefs: Prefs,
  signal?: AbortSignal,
): Promise<{ snapshot: WeatherSnapshot; fetchedAt: number; stale: boolean }> {
  const key = weatherKey(prefs.place, prefs.provider);
  const cached = readCache<WeatherSnapshot>(key, 24 * 60 * 60 * 1000);

  if (!isProviderId(prefs.provider)) throw new NetworkError("invalid_request");

  try {
    const snapshot = await loadWeather({
      provider: prefs.provider,
      place: prefs.place,
      days: FORECAST_DAYS,
    });
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    writeCache(key, snapshot);
    return { snapshot, fetchedAt: Date.now(), stale: false };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (cached) return { snapshot: cached, fetchedAt: 0, stale: true };
    throw new NetworkError(
      typeof error === "object" && error && "code" in error
        ? String((error as { code: unknown }).code)
        : "network",
    );
  }
}

/* ── поиск мест ─────────────────────────────────────────────────────────── */

interface GeoResult {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
  population?: number;
}

interface GeoResponse {
  results?: GeoResult[];
}

export async function searchPlaces(
  query: string,
  locale: string,
  signal?: AbortSignal,
): Promise<Place[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const language = isLocale(locale) ? locale : "en";
  const params = new URLSearchParams({
    name: trimmed.slice(0, 100),
    count: "8",
    format: "json",
  });

  // Open-Meteo индексирует названия по языкам: «Львів» находится только на uk,
  // «Львов» — на ru. Спрашиваем пару каталогов и сливаем.
  const languages = Array.from(
    new Set(/[\u0400-\u04FF]/.test(trimmed) ? [language, "uk", "ru"] : [language, "en"]),
  );

  const cacheKey = `places.${language}.${trimmed.toLowerCase()}`;
  const cached = readCache<Place[]>(cacheKey, 7 * 24 * 60 * 60 * 1000);

  try {
    const responses = await Promise.allSettled(
      languages.map(async (lang) => {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}&language=${lang}`,
          { signal },
        );
        if (!response.ok) throw new Error("search");
        return (await response.json()) as GeoResponse;
      }),
    );

    const seen = new Set<string>();
    const results: Place[] = [];

    for (const response of responses) {
      if (response.status !== "fulfilled") continue;
      for (const item of response.value.results ?? []) {
        if (typeof item.latitude !== "number" || typeof item.longitude !== "number") continue;
        if (!item.name) continue;
        const id = item.id ? `g:${item.id}` : `geo:${item.latitude},${item.longitude}`;
        if (seen.has(id)) continue;
        seen.add(id);
        results.push({
          id,
          name: item.name,
          admin1: item.admin1,
          country: item.country,
          countryCode: item.country_code,
          lat: item.latitude,
          lon: item.longitude,
          timezone: item.timezone,
        } as Place);
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }

    if (results.length > 0) writeCache(cacheKey, results);
    return results.length > 0 ? results : (cached ?? []);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (cached) return cached;
    throw new NetworkError("provider_error");
  }
}

/* ── обратное геокодирование (кнопка «моё место») ───────────────────────── */

interface BigDataCloud {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  countryCode?: string;
}

interface Nominatim {
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    suburb?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

export async function reversePlace(lat: number, lon: number, locale: string): Promise<Place | null> {
  const coords = clampCoordinates(lat, lon);
  if (!coords) return null;
  const language = isLocale(locale) ? locale : "en";

  try {
    const params = new URLSearchParams({
      latitude: String(coords.lat),
      longitude: String(coords.lon),
      localityLanguage: language,
    });
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?${params.toString()}`,
    );
    if (response.ok) {
      const data = (await response.json()) as BigDataCloud;
      const name = data.city || data.locality || data.principalSubdivision;
      if (name) {
        return {
          id: `geo:${coords.lat},${coords.lon}`,
          name,
          admin1: data.principalSubdivision,
          country: data.countryName,
          countryCode: data.countryCode,
          lat: coords.lat,
          lon: coords.lon,
        } as Place;
      }
    }
  } catch {
    // Переходим к Nominatim ниже.
  }

  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(coords.lat),
      lon: String(coords.lon),
      "accept-language": language,
      zoom: "10",
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`);
    if (!response.ok) return null;
    const data = (await response.json()) as Nominatim;
    const address = data.address ?? {};
    const name =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.suburb ||
      address.state;
    if (!name) return null;
    return {
      id: `geo:${coords.lat},${coords.lon}`,
      name,
      admin1: address.state,
      country: address.country,
      countryCode: address.country_code?.toUpperCase(),
      lat: coords.lat,
      lon: coords.lon,
    } as Place;
  } catch {
    return null;
  }
}

/* ── история «в этот день» ──────────────────────────────────────────────── */

export async function fetchHistory(
  lat: number,
  lon: number,
  date: string,
  signal?: AbortSignal,
): Promise<HistoryYear[]> {
  const key = `history.${lat.toFixed(3)},${lon.toFixed(3)}.${date}`;
  const cached = readCache<HistoryYear[]>(key, 30 * 24 * 60 * 60 * 1000);
  try {
    const years = await loadHistory(lat, lon, date);
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    writeCache(key, years);
    return years;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (cached) return cached;
    throw new NetworkError("provider_error");
  }
}
