/**
 * Рендер виджетов Pohoda для Windows. Один код на все 14 утверждённых видов:
 * карточка, шапка с городом, чип состояния, крупные цифры, полосы и графики на
 * canvas. Модуль используют и окно виджета, и превью в менеджере виджетов.
 *
 * Формат данных тот же, что у Android-виджетов (корень снимка Open-Meteo):
 * { place:{name,country}, now:{...}, hourly:[], daily:[], offset }.
 */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- строки */

  let MESSAGES = {};

  function t(key, ...args) {
    let value = MESSAGES[key];
    if (value === undefined) value = key;
    args.forEach((arg, index) => {
      value = String(value).replace(new RegExp(`\\{${index}\\}`, "g"), String(arg));
    });
    return value;
  }

  function locale(ctx) {
    return (ctx && ctx.units && ctx.units.locale) || "en";
  }

  /* ---------------------------------------------------------------- числа */

  const isNum = (value) => typeof value === "number" && Number.isFinite(value);
  const round = (value) => Math.round(value);

  function fahrenheit(ctx) {
    return ctx.units.temp === "f";
  }

  function convertTemp(ctx, celsius) {
    return fahrenheit(ctx) ? (celsius * 9) / 5 + 32 : celsius;
  }

  function temp(ctx, celsius) {
    if (!isNum(celsius)) return "–";
    const value = round(convertTemp(ctx, celsius));
    return `${value < 0 ? "−" : ""}${Math.abs(value)}°`;
  }

  function tempShort(ctx, celsius) {
    if (!isNum(celsius)) return "–";
    const value = round(convertTemp(ctx, celsius));
    return `${value < 0 ? "−" : ""}${Math.abs(value)}`;
  }

  function tempUnit(ctx) {
    return fahrenheit(ctx) ? "°F" : "°C";
  }

  function windUnit(ctx) {
    const unit = ctx.units.wind;
    if (unit === "ms") return t("w_unit_ms");
    if (unit === "mph") return t("w_unit_mph");
    return t("w_unit_kmh");
  }

  function windValue(ctx, kmh) {
    if (!isNum(kmh)) return "–";
    if (ctx.units.wind === "ms") return String(round(kmh / 3.6));
    if (ctx.units.wind === "mph") return String(round(kmh * 0.621371));
    return String(round(kmh));
  }

  function wind(ctx, kmh) {
    if (!isNum(kmh)) return "–";
    return `${windValue(ctx, kmh)} ${windUnit(ctx)}`;
  }

  function pressure(ctx, hpa) {
    if (!isNum(hpa)) return "–";
    if (ctx.units.pressure === "mmhg") return `${round(hpa * 0.750061683)} mmHg`;
    if (ctx.units.pressure === "inhg") return `${(hpa * 0.029529983).toFixed(2)} inHg`;
    return `${round(hpa)} hPa`;
  }

  function visibility(ctx, meters) {
    if (!isNum(meters)) return "–";
    const inches = ctx.units.precip === "in";
    const value = inches ? meters / 1609.344 : meters / 1000;
    const unit = inches ? "mi" : "km";
    return `${value < 10 ? value.toFixed(1) : round(value)} ${unit}`;
  }

  function precipNumber(ctx, mm) {
    if (!isNum(mm)) return "–";
    const value = ctx.units.precip === "in" ? mm / 25.4 : mm;
    return value < 10 ? value.toFixed(1) : String(round(value));
  }

  function precip(ctx, mm) {
    if (!isNum(mm)) return "–";
    return `${precipNumber(ctx, mm)} ${ctx.units.precip === "in" ? "in" : "mm"}`;
  }

  function precipUnit(ctx) {
    return ctx.units.precip === "in" ? "in" : "mm";
  }

  function hhmm(iso) {
    return typeof iso === "string" && iso.length >= 16 ? iso.slice(11, 16) : "";
  }

  function hourLabel(iso) {
    return typeof iso === "string" && iso.length >= 13 ? iso.slice(11, 13) : "";
  }

  function parseDateKey(key) {
    if (!key || key.length < 10) return null;
    const date = new Date(`${key.slice(0, 10)}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function weekdayShort(ctx, key) {
    const date = parseDateKey(key);
    if (!date) return "";
    const text = new Intl.DateTimeFormat(locale(ctx), {
      weekday: "short",
      timeZone: "UTC",
    }).format(date);
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function dayMonth(ctx, key) {
    const date = parseDateKey(key);
    if (!date) return key || "";
    return new Intl.DateTimeFormat(locale(ctx), {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(date);
  }

  function fullDate(ctx, iso) {
    const date = parseDateKey(iso);
    if (!date) return "";
    return new Intl.DateTimeFormat(locale(ctx), {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(date);
  }

  function parseIso(iso) {
    if (typeof iso !== "string" || iso.length < 16) return null;
    const date = new Date(`${iso.slice(0, 16)}:00Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function minutesBetween(fromIso, toIso) {
    const from = parseIso(fromIso);
    const to = parseIso(toIso);
    if (!from || !to) return 0;
    return Math.round((to.getTime() - from.getTime()) / 60000);
  }

  function duration(ctx, minutes) {
    if (!minutes || minutes <= 0) return "";
    return t("w_until_hm", Math.floor(minutes / 60), minutes % 60);
  }

  const DIR_KEYS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

  function dirIndex(degrees) {
    return ((round(((degrees % 360) + 360) % 360 / 45) % 8) + 8) % 8;
  }

  function direction(ctx, degrees) {
    if (!isNum(degrees)) return "";
    return t(`w_dir_${DIR_KEYS[dirIndex(degrees)]}`);
  }

  function directionFrom(ctx, degrees) {
    if (!isNum(degrees)) return "";
    return t("w_from", t(`w_from_${DIR_KEYS[dirIndex(degrees)]}`));
  }

  function uvLevel(ctx, uv) {
    if (uv < 3) return t("w_uv_low");
    if (uv < 6) return t("w_uv_moderate");
    if (uv < 8) return t("w_uv_high");
    if (uv < 11) return t("w_uv_very_high");
    return t("w_uv_extreme");
  }

  function uvColor(uv) {
    if (uv < 3) return "#38bdf8";
    if (uv < 6) return "#fbbf24";
    if (uv < 8) return "#f97316";
    if (uv < 11) return "#ef4444";
    return "#a855f7";
  }

  function uvHint(ctx, uv) {
    if (uv < 3) return t("w_uv_hint_low");
    if (uv < 6) return t("w_uv_hint_moderate");
    if (uv < 8) return t("w_uv_hint_high");
    if (uv < 11) return t("w_uv_hint_very_high");
    return t("w_uv_hint_extreme");
  }

  function pressureHint(ctx, hpa) {
    if (hpa >= 1020) return t("w_press_high");
    if (hpa <= 1006) return t("w_press_low");
    return t("w_press_normal");
  }

  /* ---------------------------------------------------------------- луна */

  const SYNODIC = 29.53058867;
  const NEW_MOON_REF = 947182440000;

  function moonPhase(millis) {
    const days = (millis - NEW_MOON_REF) / 86400000;
    let phase = (days % SYNODIC) / SYNODIC;
    if (phase < 0) phase += 1;
    return phase;
  }

  function moonPhaseName(phase) {
    const p = ((phase % 1) + 1) % 1;
    if (p < 0.0625 || p >= 0.9375) return t("w_phase_new");
    if (p < 0.1875) return t("w_phase_waxing_crescent");
    if (p < 0.3125) return t("w_phase_first_quarter");
    if (p < 0.4375) return t("w_phase_waxing_gibbous");
    if (p < 0.5625) return t("w_phase_full");
    if (p < 0.6875) return t("w_phase_waning_gibbous");
    if (p < 0.8125) return t("w_phase_last_quarter");
    return t("w_phase_waning_crescent");
  }

  function moonIllumination(phase) {
    return round(((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100);
  }

  function moonDaysToNext(phase) {
    const left = phase < 0.5 ? 0.5 - phase : 1 - phase;
    return Math.max(1, Math.ceil(left * SYNODIC));
  }

  /* ---------------------------------------------------------------- погода */

  function kindOf(code) {
    const c = Number(code) || 0;
    if (c === 0) return "clear";
    if (c === 1 || c === 2) return "partly";
    if (c === 3) return "overcast";
    if (c === 45 || c === 48) return "fog";
    if (c === 51 || c === 53 || c === 55) return "drizzle";
    if (c === 56 || c === 57 || c === 66 || c === 67) return "sleet";
    if (c === 61 || c === 63 || c === 80 || c === 81) return "rain";
    if (c === 65 || c === 82) return "heavy-rain";
    if (c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86) return "snow";
    if (c === 95) return "thunder";
    if (c === 96 || c === 99) return "hail";
    return "cloudy";
  }

  function iconId(kind, day) {
    if (kind === "clear") return day ? "wx-clear_day" : "wx-clear_night";
    if (kind === "partly") return day ? "wx-partly_day" : "wx-partly_night";
    if (kind === "heavy-rain") return "wx-heavy_rain";
    return `wx-${kind}`;
  }

  function icon(kind, day, cls) {
    return `<svg class="wx ${cls || ""}" viewBox="0 0 64 64" aria-hidden="true"><use href="#${iconId(kind, day)}"/></svg>`;
  }

  function condition(ctx, code) {
    return t(`cond.${kindOf(code)}`);
  }

  function tempColor(celsius) {
    const stops = [-15, 0, 15, 30];
    const colors = [
      [129, 140, 248],
      [56, 189, 248],
      [251, 191, 36],
      [251, 146, 60],
    ];
    if (!isNum(celsius)) return "#818cf8";
    if (celsius <= stops[0]) return rgb(colors[0]);
    for (let i = 1; i < stops.length; i += 1) {
      if (celsius <= stops[i]) {
        const f = (celsius - stops[i - 1]) / (stops[i] - stops[i - 1]);
        const a = colors[i - 1];
        const b = colors[i];
        return rgb(a.map((v, j) => round(v + (b[j] - v) * f)));
      }
    }
    return rgb(colors[colors.length - 1]);
  }

  function rgb(values) {
    return `rgb(${values[0]}, ${values[1]}, ${values[2]})`;
  }

  /* ---------------------------------------------------------------- данные */

  function snapshot(ctx) {
    return ctx && ctx.data ? ctx.data : null;
  }

  function now(snap) {
    return snap && snap.now ? snap.now : null;
  }

  function nowNum(snap, key) {
    const point = now(snap);
    const value = point ? point[key] : null;
    return isNum(value) ? value : NaN;
  }

  function hour(snap, index) {
    return snap && Array.isArray(snap.hourly) ? snap.hourly[index] : null;
  }

  function day(snap, index) {
    return snap && Array.isArray(snap.daily) ? snap.daily[index] : null;
  }

  function today(snap) {
    return day(snap, 0);
  }

  function placeName(ctx) {
    const snap = snapshot(ctx);
    if (snap && snap.place && snap.place.name) return snap.place.name;
    return "Pohoda";
  }

  function placeCountry(ctx) {
    const snap = snapshot(ctx);
    return snap && snap.place ? snap.place.country || "" : "";
  }

  function nowTime(ctx) {
    const snap = snapshot(ctx);
    const point = now(snap);
    return point && typeof point.time === "string" ? point.time : "";
  }

  function isDay(ctx) {
    const snap = snapshot(ctx);
    const point = now(snap);
    return !point || point.day !== false;
  }

  function kindNow(ctx) {
    const snap = snapshot(ctx);
    const point = now(snap);
    return kindOf(point ? point.code : 0);
  }

  function updated(ctx) {
    const snap = snapshot(ctx);
    const stamp = snap && snap.updated ? new Date(snap.updated) : null;
    if (!stamp) return "";
    return new Intl.DateTimeFormat(locale(ctx), { hour: "2-digit", minute: "2-digit" }).format(stamp);
  }

  /* ---------------------------------------------------------------- разметка */

  function head(ctx, extra) {
    const country = placeCountry(ctx);
    const kind = kindNow(ctx);
    const day = isDay(ctx);
    return `<div class="w-head">
      <div class="w-place"><b>${esc(placeName(ctx))}</b>${country ? `<small>${esc(country)}</small>` : ""}</div>
      <div class="w-head-right">${extra || ""}${icon(kind, day)}</div>
    </div>`;
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  }

  function chip(text, cls) {
    return text ? `<span class="chip ${cls || ""}">${esc(text)}</span>` : "";
  }

  function canvas(draw, width, height, args, cls, fill) {
    return `<canvas class="bar ${cls || ""}" data-draw="${draw}" data-args="${esc(JSON.stringify(args))}" data-w="${width}" data-h="${height}"${fill ? ' data-fill="1"' : ""}></canvas>`;
  }

  /* ---------------------------------------------------------------- виды */

  const BUILD = {};

  BUILD[1] = (ctx) => {
    const snap = snapshot(ctx);
    const todayData = today(snap);
    const pop = todayData && isNum(todayData.pop) && todayData.pop >= 0 ? todayData.pop : -1;
    const feels = nowNum(snap, "feels");
    const date = nowTime(ctx).slice(0, 10);
    return `<div class="w-card k1">
      ${head(ctx)}
      <div class="k1-main no-drag">
        <div class="big">${temp(ctx, nowNum(snap, "temp"))}</div>
        <div class="cond">${esc(condition(ctx, now(snap) ? now(snap).code : 0))}</div>
      </div>
      <div class="k1-meta">
        <span>${isNum(feels) ? esc(t("w_feels", temp(ctx, feels))) : ""}</span>
        ${todayData ? `<span class="sep">·</span><span>${temp(ctx, todayData.max)} / ${temp(ctx, todayData.min)}</span>` : ""}
        ${pop >= 0 ? chip(`↓ ${pop}%`) : ""}
      </div>
      <div class="k1-foot">
        <span class="clock no-drag js-clock" data-tap="alarm">--:--</span>
        <span class="date no-drag" data-tap="calendar">${esc(weekdayShort(ctx, date) + (date ? ", " + dayMonth(ctx, date) : ""))}</span>
      </div>
    </div>`;
  };

  BUILD[2] = (ctx) => {
    const date = nowTime(ctx).slice(0, 10);
    return `<div class="w-card k2">
      ${head(ctx)}
      <div class="k2-time no-drag" data-tap="alarm">
        <span class="js-clock">--:--</span>
      </div>
      <div class="k2-date no-drag" data-tap="calendar">${esc(fullDate(ctx, date))}</div>
      <div class="k2-weather no-drag">
        ${temp(ctx, nowNum(snapshot(ctx), "temp"))} · ${esc(condition(ctx, now(snapshot(ctx)) ? now(snapshot(ctx)).code : 0))}
      </div>
      <div class="k2-updated">${esc(t("w_updated", updated(ctx) || "—"))}</div>
    </div>`;
  };

  BUILD[3] = (ctx) => {
    const snap = snapshot(ctx);
    const count = snap && Array.isArray(snap.daily) ? Math.min(7, snap.daily.length) : 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < count; i += 1) {
      const item = day(snap, i);
      lo = Math.min(lo, item.min);
      hi = Math.max(hi, item.max);
    }
    if (!isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    if (hi - lo < 2) {
      lo -= 1;
      hi += 1;
    }
    let columns = "";
    for (let i = 0; i < 7; i += 1) {
      const item = count > i ? day(snap, i) : null;
      if (!item) {
        columns += `<div class="k3-col dim"><span class="k3-day">--</span>${icon("cloudy", true, "sm")}<span class="k3-max">–</span><span class="k3-bar"></span><span class="k3-min">–</span></div>`;
        continue;
      }
      const average = (item.min + item.max) / 2;
      columns += `<div class="k3-col">
        <span class="k3-day">${esc(weekdayShort(ctx, item.d))}</span>
        ${icon(kindOf(item.code), true, "sm")}
        <span class="k3-max">${tempShort(ctx, item.max)}</span>
        <span class="k3-bar">${canvas("vrange", 10, 78, [item.min, item.max, lo, hi, tempColor(average)], "v", true)}</span>
        <span class="k3-min">${tempShort(ctx, item.min)}</span>
      </div>`;
    }
    return `<div class="w-card k3">
      ${head(ctx)}
      <div class="k3-grid">${columns}</div>
      <div class="k3-legend">
        <span>${temp(ctx, lo)} … ${temp(ctx, hi)}</span>
        ${canvas("gradient", 120, 4, [["#818cf8", "#38bdf8", "#fbbf24", "#fb923c"]], "legend")}
      </div>
    </div>`;
  };

  BUILD[4] = (ctx) => {
    const snap = snapshot(ctx);
    let columns = "";
    for (let i = 0; i < 8; i += 1) {
      const item = hour(snap, i);
      const pop = item && isNum(item.pop) ? item.pop : -1;
      columns += `<div class="k4-col ${i === 0 ? "now" : ""}">
        <span class="k4-hour">${item ? esc(hourLabel(item.t)) : "--"}</span>
        ${item ? icon(kindOf(item.code), item.day !== false, "sm") : icon("cloudy", true, "sm")}
        <span class="k4-temp">${item ? tempShort(ctx, item.temp) : "–"}</span>
        <span class="k4-pop ${pop >= 50 ? "wet" : ""}">${pop >= 0 ? pop + "%" : ""}</span>
      </div>`;
    }
    return `<div class="w-card k4">
      ${head(ctx)}
      <div class="k4-grid">${columns}</div>
    </div>`;
  };

  BUILD[5] = (ctx) => {
    const snap = snapshot(ctx);
    const tiles = [
      [t("w_wind"), wind(ctx, nowNum(snap, "wind")), `${direction(ctx, nowNum(snap, "dir"))}${isNum(nowNum(snap, "gust")) ? " · " + t("w_gust") + " " + round(nowNum(snap, "gust")) : ""}`],
      [t("w_humidity"), isNum(nowNum(snap, "hum")) ? `${round(nowNum(snap, "hum"))}%` : "–", isNum(nowNum(snap, "dew")) ? `${t("w_dew")} ${temp(ctx, nowNum(snap, "dew"))}` : ""],
      [t("w_pressure"), pressure(ctx, nowNum(snap, "press")), isNum(nowNum(snap, "press")) ? pressureHint(ctx, nowNum(snap, "press")) : ""],
      [t("w_uv"), isNum(nowNum(snap, "uv")) ? String(round(nowNum(snap, "uv"))) : "–", isNum(nowNum(snap, "uv")) ? uvLevel(ctx, nowNum(snap, "uv")) : ""],
      [t("w_visibility"), visibility(ctx, nowNum(snap, "vis")), condition(ctx, now(snap) ? now(snap).code : 0)],
      [t("w_clouds"), isNum(nowNum(snap, "cloud")) ? `${round(nowNum(snap, "cloud"))}%` : "–", ""],
    ];
    const grid = tiles
      .map(
        ([label, value, sub]) => `<div class="tile">
          <span class="tile-label">${esc(label)}</span>
          <span class="tile-value">${esc(value)}</span>
          <span class="tile-sub">${esc(sub)}</span>
        </div>`,
      )
      .join("");
    return `<div class="w-card k5">${head(ctx)}<div class="k5-grid">${grid}</div></div>`;
  };

  BUILD[7] = (ctx) => {
    const phase = moonPhase(Date.now());
    const illum = moonIllumination(phase);
    const days = moonDaysToNext(phase);
    return `<div class="w-card k7">
      <div class="w-head"><div class="w-place"><b>${esc(t("w_moon"))}</b></div>${icon(kindNow(ctx), isDay(ctx))}</div>
      <div class="k7-body">
        ${canvas("moon", 132, 132, [phase], "moon")}
        <div class="k7-text">
          <span class="k7-phase">${esc(moonPhaseName(phase))}</span>
          <span class="k7-illum">${esc(t("w_illuminated", illum))}</span>
          <span class="k7-next">${esc(t(phase < 0.5 ? "w_next_full" : "w_next_new", days))}</span>
        </div>
      </div>
    </div>`;
  };

  BUILD[8] = (ctx) => {
    const snap = snapshot(ctx);
    const rate = nowNum(snap, "precip");
    const code = now(snap) ? now(snap).code : 0;
    const kind = kindOf(code);
    const snow = kind === "snow" || kind === "sleet";
    let peak = -1;
    let peakHour = "";
    let peakIndex = -1;
    const bars = [];
    for (let i = 0; i < 8; i += 1) {
      const item = hour(snap, i);
      const pop = item && isNum(item.pop) ? item.pop : -1;
      bars.push({ pop, label: item ? hourLabel(item.t) : "" });
      if (pop > peak) {
        peak = pop;
        peakIndex = i;
        peakHour = item ? hourLabel(item.t) : "";
      }
    }
    const columns = bars
      .map(
        (bar, index) => `<div class="k8-col">
          <span class="k8-pop ${index === peakIndex ? "peak" : ""}">${bar.pop >= 0 ? bar.pop : ""}</span>
          ${canvas("vbar", 34, 96, [Math.max(0, bar.pop) / 100, snow ? ["#e0e7ff", "#a5b4fc"] : ["#7dd3fc", "#38bdf8"], index === peakIndex ? (snow ? ["#c7d2fe", "#818cf8"] : ["#a5b4fc", "#6366f1"]) : null], "v")}
          <span class="k8-hour">${esc(bar.label)}</span>
        </div>`,
      )
      .join("");
    const todayData = today(snap);
    const sum = todayData && isNum(todayData.precip) ? todayData.precip : NaN;
    const kindLine = isNum(rate) && rate > 0
      ? `${t(intensityKey(rate))} ${t(`w_kind_${kind === "snow" || kind === "sleet" ? kind : "rain"}`).toLowerCase()}`
      : t("w_dry");
    return `<div class="w-card k8">
      ${head(ctx, chip(t(`w_kind_${kind === "snow" ? "snow" : kind === "sleet" ? "sleet" : "rain"}`), "soft"))}
      <div class="k8-top">
        <span class="k8-rate">${isNum(rate) ? precipNumber(ctx, rate) : "–"}</span>
        <span class="k8-unit">${esc(precipUnit(ctx))}/${esc(t("w_hours"))}</span>
        <span class="k8-kind">${esc(kindLine)}</span>
        <span class="k8-peak">${peak > 0 ? esc(t("w_peak", peak, peakHour + ":00")) : ""}</span>
      </div>
      <div class="k8-bars">${columns}</div>
      <div class="k8-foot">
        <span>${esc(t("w_per_day"))}</span>
        <b>${precip(ctx, sum)}</b>
        <span class="k8-foot-peak">${peak > 0 ? esc(t("w_peak", peak, peakHour + ":00")) : ""}</span>
      </div>
    </div>`;
  };

  function intensityKey(mm) {
    if (mm >= 4) return "w_int_heavy";
    if (mm >= 1) return "w_int_moderate";
    return "w_int_light";
  }

  BUILD[9] = (ctx) => {
    const snap = snapshot(ctx);
    const todayData = today(snap);
    const next = hour(snap, 1);
    return `<div class="w-card k9">
      <div class="k9-place">${esc(placeName(ctx))}</div>
      ${icon(kindNow(ctx), isDay(ctx), "sm")}
      <div class="k9-temp">${temp(ctx, nowNum(snap, "temp"))}</div>
      <div class="k9-cond">${esc(condition(ctx, now(snap) ? now(snap).code : 0))}</div>
      <div class="k9-range">${todayData ? `${tempShort(ctx, todayData.max)} / ${tempShort(ctx, todayData.min)}` : ""}</div>
      <div class="k9-wind">${esc(wind(ctx, nowNum(snap, "wind")))}</div>
      <div class="k9-next">${next ? `› ${tempShort(ctx, next.temp)}` : ""}</div>
    </div>`;
  };

  BUILD[10] = (ctx) => {
    const snap = snapshot(ctx);
    const todayData = today(snap);
    const temps = [];
    for (let i = 0; i < 24 && hour(snap, i); i += 1) temps.push(hour(snap, i).temp);
    const tiles = [
      [t("w_wind"), wind(ctx, nowNum(snap, "wind"))],
      [t("w_humidity"), isNum(nowNum(snap, "hum")) ? `${round(nowNum(snap, "hum"))}%` : "–"],
      [t("w_pressure"), pressure(ctx, nowNum(snap, "press")).split(" ")[0]],
      [t("w_uv"), isNum(nowNum(snap, "uv")) ? String(round(nowNum(snap, "uv"))) : "–"],
    ];
    return `<div class="w-card k10">
      ${head(ctx)}
      <div class="k10-date">${todayData ? `${esc(t("w_today"))} · ${esc(dayMonth(ctx, todayData.d))}` : ""}</div>
      <div class="k10-main no-drag">
        <div class="big">${temp(ctx, nowNum(snap, "temp"))}</div>
        <div class="k10-side">
          <span class="cond">${esc(condition(ctx, now(snap) ? now(snap).code : 0))}</span>
          <span class="muted">${isNum(nowNum(snap, "feels")) ? esc(t("w_feels", temp(ctx, nowNum(snap, "feels")))) : ""}</span>
        </div>
      </div>
      ${canvas("spark", 320, 56, [temps], "spark")}
      <div class="k10-tiles">${tiles
        .map(
          ([label, value]) => `<div class="tile">
            <span class="tile-label">${esc(label)}</span>
            <span class="tile-value">${esc(value)}</span>
          </div>`,
        )
        .join("")}</div>
      <div class="k10-foot">
        <span>↑ ${esc(hhmm(todayData ? todayData.sunrise : ""))}</span>
        <span>↓ ${esc(hhmm(todayData ? todayData.sunset : ""))}</span>
        <span>${todayData && todayData.pop >= 0 ? `☂ ${todayData.pop}%` : ""}</span>
      </div>
    </div>`;
  };

  BUILD[11] = (ctx) => {
    const snap = snapshot(ctx);
    const count = snap && Array.isArray(snap.daily) ? Math.min(7, snap.daily.length) : 0;
    let lo = Infinity;
    let hi = -Infinity;
    let coldest = 0;
    for (let i = 0; i < count; i += 1) {
      const item = day(snap, i);
      if (item.min < lo) {
        lo = item.min;
        coldest = i;
      }
      hi = Math.max(hi, item.max);
    }
    if (!isFinite(lo)) {
      lo = 0;
      hi = 10;
    }
    const rangeMax = Math.ceil(hi + 1);
    const rangeMin = Math.floor(lo - 1);
    const span = Math.max(1, rangeMax - rangeMin);
    let rows = "";
    for (let i = 0; i < 7; i += 1) {
      const item = i < count ? day(snap, i) : null;
      if (!item) {
        rows += `<div class="k11-row dim"><span>--</span><b>–</b><span class="k11-band"></span><span>–</span></div>`;
        continue;
      }
      const top = (rangeMax - item.max) / span;
      const height = (item.max - item.min) / span;
      rows += `<div class="k11-row">
        <span class="k11-day">${esc(weekdayShort(ctx, item.d))}</span>
        <b>${tempShort(ctx, item.max)}</b>
        <span class="k11-band">${canvas("band", 40, 132, [top, height, i === 0 ? ["#a5b4fc", "#6366f1"] : ["#fbbf24", "#818cf8"]], "v", true)}</span>
        <span class="k11-min">${tempShort(ctx, item.min)}</span>
      </div>`;
    }
    let hint = t("w_even");
    let warmest = 0;
    for (let i = 1; i < count; i += 1) if (day(snap, i).max > day(snap, warmest).max) warmest = i;
    if (count > 1 && warmest > 0 && day(snap, warmest).max > day(snap, 0).max + 0.5) {
      hint = t("w_warmer", weekdayShort(ctx, day(snap, warmest).d));
    }
    return `<div class="w-card k11">
      ${head(ctx)}
      <div class="k11-body">
        <div class="k11-axis"><span>${temp(ctx, rangeMax)}</span><span>${temp(ctx, (rangeMax + rangeMin) / 2)}</span><span>${temp(ctx, rangeMin)}</span></div>
        <div class="k11-rows">${rows}</div>
      </div>
      <div class="k11-foot">
        <span>${esc(t("w_coldest"))} <b>${count ? esc(weekdayShort(ctx, day(snap, coldest).d) + ", " + temp(ctx, lo)) : "–"}</b></span>
        <span class="muted">${esc(hint)}</span>
      </div>
    </div>`;
  };

  BUILD[12] = (ctx) => {
    const date = nowTime(ctx).slice(0, 10);
    return `<div class="w-card k12">
      ${head(ctx, `<span class="k12-title">${esc(t("w_clock"))}</span>`)}
      <div class="k12-dial no-drag" data-tap="alarm">${canvas("dial", 120, 120, [], "dial")}</div>
      <div class="k12-foot">
        <span class="no-drag" data-tap="calendar">${esc(weekdayShort(ctx, date) + (date ? ", " + dayMonth(ctx, date) : ""))}</span>
        <span>${temp(ctx, nowNum(snapshot(ctx), "temp"))} · ${esc(condition(ctx, now(snapshot(ctx)) ? now(snapshot(ctx)).code : 0))}</span>
      </div>
    </div>`;
  };

  BUILD[13] = (ctx) => {
    const snap = snapshot(ctx);
    const value = nowNum(snap, "uv");
    const daily = today(snap) && isNum(today(snap).uv) ? today(snap).uv : NaN;
    return `<div class="w-card k13">
      <div class="k13-top">
        <span class="k13-cap">UV</span>
        <span class="k13-val" style="color:${isNum(value) ? uvColor(value) : "inherit"}">${isNum(value) ? round(value) : "–"}</span>
        <span class="k13-level">${isNum(value) ? esc(uvLevel(ctx, value)) : ""}</span>
        <span class="k13-max">${isNum(daily) ? esc(t("w_peak_day", round(daily))) : ""}</span>
      </div>
      ${canvas("uv", 180, 10, [isNum(value) ? value : 0], "uv")}
      <div class="k13-hint">${isNum(value) ? esc(uvHint(ctx, value)) : ""}</div>
    </div>`;
  };

  BUILD[14] = (ctx) => {
    const snap = snapshot(ctx);
    const speed = nowNum(snap, "wind");
    const gust = nowNum(snap, "gust");
    const degrees = nowNum(snap, "dir");
    return `<div class="w-card k14">
      <div class="k14-compass">${canvas("compass", 64, 64, [isNum(degrees) ? degrees : NaN], "compass")}</div>
      <div class="k14-main">
        <div class="k14-speed"><span class="big sm">${isNum(speed) ? windValue(ctx, speed) : "–"}</span><span class="k14-unit">${esc(windUnit(ctx))}</span></div>
        <div class="k14-dir">${esc(direction(ctx, degrees))}</div>
      </div>
      <div class="k14-gust">
        <span>${esc(t("w_gust"))}</span>
        <b>${isNum(gust) ? windValue(ctx, gust) : "–"}</b>
      </div>
    </div>`;
  };

  BUILD[15] = (ctx) => {
    const snap = snapshot(ctx);
    const phase = moonPhase(Date.now());
    const todayData = today(snap);
    const day = isDay(ctx);
    const target = todayData ? (day ? todayData.sunset : todayData.sunrise) : "";
    const minutes = minutesBetween(nowTime(ctx), target);
    return `<div class="w-card k15">
      ${head(ctx, `<span class="k15-title">${esc(t("w_night"))}</span>`)}
      <div class="k15-body">
        <div class="k15-moon">${canvas("moon", 48, 48, [phase], "moon sm")}</div>
        <div class="k15-phase">${esc(t("w_phase_line", moonPhaseName(phase), moonIllumination(phase)))}</div>
      </div>
      <div class="k15-sun">
        <span class="k15-suntime">${esc(hhmm(target))}</span>
        <span class="k15-sunlabel">${esc(t(day ? "w_sunset" : "w_dawn"))}</span>
        <span class="k15-until">${esc(t(day ? "w_until_evening" : "w_until_morning"))} ${esc(duration(ctx, minutes))}</span>
      </div>
      <div class="k15-now">
        <span class="big sm">${temp(ctx, nowNum(snap, "temp"))}</span>
        <span class="cond">${esc(condition(ctx, now(snap) ? now(snap).code : 0))}</span>
      </div>
      <div class="k15-foot">
        <span>${isNum(nowNum(snap, "feels")) ? esc(t("w_feels", temp(ctx, nowNum(snap, "feels")))) : ""}</span>
        <span>${esc(t("w_wind_line", wind(ctx, nowNum(snap, "wind"))))}</span>
      </div>
    </div>`;
  };

  /* ---------------------------------------------------------------- canvas */

  function fit(canvasEl) {
    const fill = canvasEl.dataset.fill === "1";
    const parent = canvasEl.parentElement;
    const cssW = fill
      ? Math.max(1, parent ? parent.clientWidth : 0)
      : Number(canvasEl.dataset.w) || canvasEl.clientWidth || 100;
    const cssH = fill
      ? Math.max(1, parent ? parent.clientHeight : 0)
      : Number(canvasEl.dataset.h) || canvasEl.clientHeight || 40;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvasEl.width = Math.max(1, Math.round(cssW * dpr));
    canvasEl.height = Math.max(1, Math.round(cssH * dpr));
    canvasEl.style.width = `${cssW}px`;
    canvasEl.style.height = `${cssH}px`;
    const ctx = canvasEl.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: cssW, h: cssH };
  }

  function roundedTrack(ctx, x, y, w, h, color, radius) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function drawVBar(ctx, w, h, fraction, top, bottom, track) {
    roundedTrack(ctx, 0, 0, w, h, track, w / 2);
    const filled = Math.max(0, Math.min(1, fraction)) * h;
    if (filled < 2) return;
    const grad = ctx.createLinearGradient(0, h - filled, 0, h);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(0, h - filled, w, filled, w / 2);
    ctx.fill();
  }

  const DRAW = {};

  DRAW.vrange = (ctx, w, h, args) => {
    const [min, max, lo, hi, color] = args;
    const span = Math.max(1, hi - lo);
    const top = ((hi - max) / span) * h;
    const height = Math.max(4, ((max - min) / span) * h);
    roundedTrack(ctx, 0, 0, w, h, "rgba(148, 163, 196, 0.18)", w / 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, top, w, height, w / 2);
    ctx.fill();
  };

  DRAW.gradient = (ctx, w, h, args) => {
    const colors = args[0] || [];
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    colors.forEach((color, index) => grad.addColorStop(index / Math.max(1, colors.length - 1), color));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, h / 2);
    ctx.fill();
  };

  DRAW.vbar = (ctx, w, h, args) => {
    const [fraction, pair, peakPair] = args;
    const track = "rgba(148, 163, 196, 0.16)";
    drawVBar(ctx, w, h, fraction, (peakPair || pair)[0], (peakPair || pair)[1], track);
  };

  DRAW.spark = (ctx, w, h, args) => {
    const values = (args[0] || []).filter((value) => isNum(value));
    if (values.length < 2) return;
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const span = Math.max(0.5, hi - lo);
    const pad = 6;
    const x = (index) => pad + (index / (values.length - 1)) * (w - pad * 2);
    const y = (value) => pad + (1 - (value - lo) / span) * (h - pad * 2);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(129, 140, 248, 0.35)");
    grad.addColorStop(1, "rgba(129, 140, 248, 0)");
    ctx.beginPath();
    ctx.moveTo(x(0), h);
    values.forEach((value, index) => ctx.lineTo(x(index), y(value)));
    ctx.lineTo(x(values.length - 1), h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    values.forEach((value, index) => (index === 0 ? ctx.moveTo(x(index), y(value)) : ctx.lineTo(x(index), y(value))));
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = "#818cf8";
    ctx.beginPath();
    ctx.arc(x(values.length - 1), y(values[values.length - 1]), 2.6, 0, Math.PI * 2);
    ctx.fill();
  };

  DRAW.band = (ctx, w, h, args) => {
    const [top, height, pair] = args;
    roundedTrack(ctx, 0, 0, w, h, "rgba(148, 163, 196, 0.16)", w / 2);
    const y = top * h;
    const bandHeight = Math.max(6, height * h);
    const grad = ctx.createLinearGradient(0, y, 0, y + bandHeight);
    grad.addColorStop(0, pair[0]);
    grad.addColorStop(1, pair[1]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(0, y, w, bandHeight, w / 2);
    ctx.fill();
  };

  DRAW.uv = (ctx, w, h, args) => {
    const value = Math.max(0, Math.min(12, args[0] || 0));
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    ["#38bdf8", "#fbbf24", "#f97316", "#ef4444", "#a855f7"].forEach((color, index) => grad.addColorStop(index / 4, color));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, h / 2);
    ctx.fill();
    const x = (value / 12) * w;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(7, 12, 24, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(Math.min(w - 1, Math.max(1, x)), h / 2, h * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  DRAW.compass = (ctx, w, h, args) => {
    const degrees = args[0];
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 2;
    ctx.strokeStyle = "rgba(148, 163, 196, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const inner = radius - (i % 4 === 0 ? 5 : 3);
      ctx.strokeStyle = i % 4 === 0 ? "rgba(148, 163, 196, 0.75)" : "rgba(148, 163, 196, 0.35)";
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(angle) * inner, cy - Math.cos(angle) * inner);
      ctx.lineTo(cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius);
      ctx.stroke();
    }
    ["N", "E", "S", "W"].forEach((label, index) => {
      const angle = (index / 4) * Math.PI * 2;
      ctx.fillStyle = "rgba(148, 163, 196, 0.85)";
      ctx.font = "600 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx + Math.sin(angle) * (radius - 10), cy - Math.cos(angle) * (radius - 10));
    });
    if (!isNum(degrees)) return;
    const angle = (degrees * Math.PI) / 180;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "#818cf8";
    ctx.beginPath();
    ctx.moveTo(0, -radius + 14);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(148, 163, 196, 0.7)";
    ctx.beginPath();
    ctx.moveTo(0, radius - 14);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#818cf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  };

  DRAW.moon = (ctx, w, h, args) => {
    const phase = ((args[0] % 1) + 1) % 1;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 2;
    ctx.fillStyle = "rgba(148, 163, 196, 0.14)";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#d7e2f2";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(148, 163, 196, 0.25)";
    [[-0.3, -0.25, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.12]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(cx + dx * radius, cy + dy * radius, r * radius, 0, Math.PI * 2);
      ctx.fill();
    });

    const angle = phase * Math.PI * 2;
    const shade = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0);
    const lit = (1 - Math.cos(angle)) / 2; // 0 = новолуние, 1 = полная
    const waxing = phase < 0.5;
    // Затемнение ведёт себя как эллипс: при растущей луне тень слева.
    const offset = (1 - lit) * radius * (waxing ? 1 : -1);
    ctx.fillStyle = "rgba(7, 12, 24, 0.82)";
    ctx.beginPath();
    ctx.ellipse(cx + offset, cy, radius * (1 - lit), radius, 0, 0, Math.PI * 2);
    ctx.fill();
    if (lit > 0.5) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.ellipse(cx + offset, cy, radius * (lit * 2 - 1), radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    void shade;
  };

  DRAW.dial = (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 2;
    ctx.strokeStyle = "rgba(148, 163, 196, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const inner = radius - (i % 3 === 0 ? 9 : 5);
      ctx.strokeStyle = i % 3 === 0 ? "rgba(232, 238, 252, 0.9)" : "rgba(148, 163, 196, 0.5)";
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(angle) * inner, cy - Math.cos(angle) * inner);
      ctx.lineTo(cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius);
      ctx.stroke();
    }
    const nowDate = new Date();
    const seconds = nowDate.getSeconds();
    const minutes = nowDate.getMinutes() + seconds / 60;
    const hours = (nowDate.getHours() % 12) + minutes / 60;
    const hand = (angle, length, width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(angle) * length, cy - Math.cos(angle) * length);
      ctx.stroke();
    };
    hand((hours / 12) * Math.PI * 2, radius * 0.5, 3.5, "#e8eefc");
    hand((minutes / 60) * Math.PI * 2, radius * 0.72, 2.5, "#e8eefc");
    hand((seconds / 60) * Math.PI * 2, radius * 0.78, 1, "#818cf8");
    ctx.fillStyle = "#818cf8";
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  };

  function paint(root) {
    root.querySelectorAll("canvas[data-draw]").forEach((canvasEl) => {
      const draw = DRAW[canvasEl.dataset.draw];
      if (!draw) return;
      let args = [];
      try {
        args = JSON.parse(canvasEl.dataset.args || "[]");
      } catch {
        args = [];
      }
      const { ctx, w, h } = fit(canvasEl);
      draw(ctx, w, h, args);
    });
  }

  /* ---------------------------------------------------------------- публичный API */

  function themeVars(themeId, themes) {
    const meta = (themes && themes[themeId]) || (themes && themes.midnight) || {
      scheme: "dark",
      bg: "#070c18",
      card: "#101a2c",
      accent: "#818cf8",
      line: "#22304d",
    };
    const dark = meta.scheme !== "light";
    return {
      dark,
      style: `--bg:${meta.bg};--card:${meta.card};--accent:${meta.accent};--line:${meta.line};--text:${dark ? "#e8eefc" : "#0f1b2d"};--muted:${dark ? "#94a3c4" : "#55637a"};`,
    };
  }

  function render(kind, ctx, options) {
    const build = BUILD[kind];
    if (!build) return "";
    const themes = (options && options.themes) || {};
    const theme = themeVars(ctx && ctx.units ? ctx.units.theme : "midnight", themes);
    const html = build(ctx);
    return html.replace(/class="w-card([^"]*)"/, (_, rest) =>
      `class="w-card${rest} ${theme.dark ? "dark" : "light"}" style="${theme.style}"`,
    );
  }

  function mount(root, kind, ctx, options) {
    root.innerHTML = render(kind, ctx, options);
    paint(root);
    return root.firstElementChild;
  }

  function setMessages(messages) {
    MESSAGES = messages || {};
  }

  window.PohodaRender = {
    setMessages,
    render,
    mount,
    paint,
    t,
    temp,
    tempShort,
    tempUnit,
    wind,
    windValue,
    windUnit,
    pressure,
    visibility,
    precip,
    precipUnit,
    precipNumber,
    hhmm,
    hourLabel,
    weekdayShort,
    dayMonth,
    fullDate,
    duration,
    minutesBetween,
    direction,
    directionFrom,
    uvLevel,
    uvColor,
    uvHint,
    pressureHint,
    moonPhase,
    moonPhaseName,
    moonIllumination,
    kindOf,
    icon,
    condition,
    tempColor,
    nowTime,
    isDay,
    kindNow,
    snapshot,
    now,
    day,
    hour,
    today,
    placeName,
    esc,
  };
})();
