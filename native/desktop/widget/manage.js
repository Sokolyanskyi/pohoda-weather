/**
 * Менеджер виджетов: добавить/настроить/удалить виджеты на рабочем столе,
 * общие настройки (тема, язык, единицы, город). Превью видов рисует тот же
 * render.js, что и сами окна виджетов, поэтому картинка честная.
 */
(async function () {
  "use strict";

  const api = window.pohoda;
  const R = window.PohodaRender;
  if (!api || !R) return;

  const assets = await api.assets();
  let state = await api.state();
  if (!state) return;

  const KINDS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const BASE = {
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

  const $ = (id) => document.getElementById(id);

  function language() {
    const locale = state.global.locale || navigator.language.slice(0, 2);
    return assets.i18n[locale] ? locale : "en";
  }

  function messages() {
    return assets.i18n[language()] || assets.i18n.en || {};
  }

  function nameOf(kind) {
    const msg = messages();
    return msg[`w_name_${kind}`] || `Виджет ${kind}`;
  }

  function units() {
    return {
      temp: state.global.temp || "c",
      wind: state.global.wind || "kmh",
      pressure: state.global.pressure || "hpa",
      precip: state.global.precip || "mm",
      locale: language(),
      theme: state.global.theme || "midnight",
    };
  }

  /* -------------------------------------------------------------- демо */

  function demo() {
    const nowDate = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const isoHour = (date) =>
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
    const isoDate = (date) =>
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

    const hours = [];
    for (let i = 0; i < 24; i += 1) {
      const date = new Date(nowDate.getTime() + i * 3600000);
      const h = date.getHours();
      hours.push({
        t: isoHour(date),
        temp: Math.round((17 + 4 * Math.sin(((h - 8) / 24) * Math.PI * 2)) * 10) / 10,
        code: [0, 1, 2, 3, 61, 2, 0][i % 7],
        pop: [0, 10, 20, 40, 70, 45, 15][i % 7],
        precip: i % 7 === 4 ? 0.6 : 0,
        day: h >= 8 && h < 18,
      });
    }

    const days = [];
    const maxes = [19, 21, 18, 15, 12, 14, 16];
    const mins = [11, 12, 10, 7, 4, 5, 8];
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(nowDate.getTime() + i * 86400000);
      days.push({
        d: isoDate(date),
        code: [2, 0, 61, 3, 71, 1, 2][i],
        max: maxes[i],
        min: mins[i],
        pop: [20, 5, 65, 30, 80, 10, 15][i],
        precip: [0.4, 0, 3.2, 0.8, 5.6, 0.1, 0.2][i],
        sunrise: `${isoDate(date)}T07:52`,
        sunset: `${isoDate(date)}T15:58`,
        uv: [1.2, 1.5, 0.6, 0.9, 0.4, 1.1, 1.3][i],
        wind: [14, 9, 22, 17, 25, 11, 13][i],
        gust: [26, 18, 38, 30, 44, 20, 24][i],
        dir: [225, 190, 260, 240, 300, 210, 230][i],
      });
    }

    return {
      v: 1,
      place: state.global.place
        ? { name: state.global.place.name, country: state.global.place.country || "" }
        : { name: "Київ", country: "Україна" },
      tz: "Europe/Kyiv",
      offset: 7200,
      updated: Date.now(),
      now: {
        time: isoHour(nowDate),
        temp: 18.4,
        feels: 17.2,
        code: 2,
        day: nowDate.getHours() >= 8 && nowDate.getHours() < 18,
        hum: 62,
        press: 1014,
        wind: 14,
        gust: 26,
        dir: 225,
        precip: 0.2,
        cloud: 45,
        uv: 3.4,
        dew: 11,
      },
      hourly: hours,
      daily: days,
    };
  }

  const demoSnapshot = demo();

  /* -------------------------------------------------------------- галерея */

  function renderGallery() {
    const gallery = $("gallery");
    gallery.innerHTML = "";
    for (const kind of KINDS) {
      const card = document.createElement("article");
      card.className = "tile-card";
      const [w, h] = BASE[kind];
      card.innerHTML = `
        <div class="mini" data-w="${w}" data-h="${h}"><div></div></div>
        <div class="tile-foot">
          <b>${R.esc(nameOf(kind))}</b>
          <span>${w}×${h}</span>
          <button type="button" data-add="${kind}">Добавить</button>
        </div>`;
      gallery.appendChild(card);
    }
    layoutPreviews();
  }

  function layoutPreviews() {
    document.querySelectorAll(".mini").forEach((mini) => {
      const w = Number(mini.dataset.w);
      const h = Number(mini.dataset.h);
      const inner = mini.firstElementChild;
      const available = mini.clientWidth || 226;
      const scale = Math.min(available / w, mini.clientHeight / h);
      inner.style.width = `${w}px`;
      inner.style.height = `${h}px`;
      inner.style.display = "flex";
      inner.style.flexDirection = "column";
      inner.style.transform = `scale(${scale})`;
      inner.style.transformOrigin = "top left";
      if (!inner.dataset.filled) {
        inner.innerHTML = R.render(Number(mini.parentElement.querySelector("[data-add]").dataset.add), {
          data: demoSnapshot,
          units: units(),
        }, { themes: assets.themes });
        R.paint(inner);
        inner.dataset.filled = "1";
      }
    });
  }

  window.addEventListener("resize", layoutPreviews);

  $("gallery").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-add]");
    if (!button) return;
    state = (await api.add(Number(button.dataset.add))) || state;
    renderList();
  });

  /* -------------------------------------------------------------- список */

  function widgetById(id) {
    return state.widgets.find((widget) => widget.id === id);
  }

  function renderList() {
    const list = $("list");
    list.innerHTML = "";
    $("empty").style.display = state.widgets.length ? "none" : "";
    for (const widget of state.widgets) {
      const item = document.createElement("article");
      item.className = "wid";
      item.dataset.id = widget.id;
      const place = widget.place
        ? widget.place.name
        : state.global.place
          ? `${state.global.place.name} (из приложения)`
          : "Город из приложения";
      item.innerHTML = `
        <div class="wid-head">
          <b>${R.esc(nameOf(widget.kind))}</b>
          <span class="dim">${BASE[widget.kind] ? BASE[widget.kind].join("×") : ""}</span>
          <button class="close" type="button" data-remove title="Удалить">✕</button>
        </div>
        <label class="line">Размер
          <input type="range" data-key="scale" min="0.7" max="2" step="0.05" value="${widget.scale ?? 1}" />
          <output>${Math.round((widget.scale ?? 1) * 100)}%</output>
        </label>
        <label class="line">Прозрачность
          <input type="range" data-key="opacity" min="0.35" max="1" step="0.05" value="${widget.opacity ?? 1}" />
          <output>${Math.round((widget.opacity ?? 1) * 100)}%</output>
        </label>
        <div class="flags">
          <label><input type="checkbox" data-flag="alwaysOnTop" ${widget.alwaysOnTop ? "checked" : ""} /> Поверх окон</label>
          <label><input type="checkbox" data-flag="locked" ${widget.locked ? "checked" : ""} /> Закрепить</label>
          <label><input type="checkbox" data-flag="visible" ${widget.visible !== false ? "checked" : ""} /> Показывать</label>
        </div>
        <div class="place-line">${R.esc(place)}</div>`;
      list.appendChild(item);
    }
  }

  function readPatch(item, key, value) {
    if (key === "scale" || key === "opacity") return { [key]: Number(value) };
    return { [key]: value };
  }

  $("list").addEventListener("input", async (event) => {
    const item = event.target.closest(".wid");
    if (!item) return;
    const key = event.target.dataset.key;
    if (!key) return;
    const output = event.target.parentElement.querySelector("output");
    if (output) output.textContent = `${Math.round(Number(event.target.value) * 100)}%`;
    const next = await api.update(item.dataset.id, readPatch(item, key, event.target.value));
    if (next) state = next;
  });

  $("list").addEventListener("change", async (event) => {
    const item = event.target.closest(".wid");
    if (!item) return;
    const flag = event.target.dataset.flag;
    if (!flag) return;
    const next = await api.update(item.dataset.id, { [flag]: event.target.checked });
    if (next) state = next;
  });

  $("list").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    const item = button.closest(".wid");
    const next = await api.remove(item.dataset.id);
    if (next) state = next;
    renderList();
  });

  /* -------------------------------------------------------------- настройки */

  function fillSelect(select, values, current, label) {
    select.innerHTML = values
      .map((value) => `<option value="${R.esc(value)}">${R.esc(label ? label(value) : value)}</option>`)
      .join("");
    select.value = current;
  }

  function syncControls() {
    const themes = Object.keys(assets.themes);
    fillSelect($("theme"), themes, state.global.theme || "midnight");
    fillSelect($("locale"), ["", "en", "ru", "uk", "pl", "de", "es"], state.global.locale || "", (value) =>
      value ? value.toUpperCase() : "Как в приложении",
    );
    $("temp").value = state.global.temp || "c";
    $("wind").value = state.global.wind || "kmh";
    $("pressure").value = state.global.pressure || "hpa";
    $("precip").value = state.global.precip || "mm";
    $("refreshMin").value = state.global.refreshMin || 10;
    $("followApp").checked = !!state.global.followApp;
    $("widgetsVisible").checked = state.global.widgetsVisible !== false;
    $("autostart").checked = !!state.global.autostart;
    $("startHidden").checked = !!state.global.startHidden;
    $("placeCurrent").textContent = state.global.place
      ? `Сейчас: ${state.global.place.name}${state.global.place.country ? ", " + state.global.place.country : ""}`
      : "Сейчас: город берётся из приложения";
  }

  async function setGlobal(patch) {
    state = (await api.global(patch)) || state;
    syncControls();
    layoutPreviews();
  }

  [
    ["theme", "theme"],
    ["locale", "locale"],
    ["temp", "temp"],
    ["wind", "wind"],
    ["pressure", "pressure"],
    ["precip", "precip"],
  ].forEach(([id, key]) => {
    $(id).addEventListener("change", (event) => setGlobal({ [key]: event.target.value }));
  });

  $("refreshMin").addEventListener("change", (event) =>
    setGlobal({ refreshMin: Math.min(120, Math.max(5, Number(event.target.value) || 10)) }),
  );

  [
    ["followApp", "followApp"],
    ["widgetsVisible", "widgetsVisible"],
    ["autostart", "autostart"],
    ["startHidden", "startHidden"],
  ].forEach(([id, key]) => {
    $(id).addEventListener("change", (event) => setGlobal({ [key]: event.target.checked }));
  });

  /* -------------------------------------------------------------- город */

  let searchTimer = null;

  async function searchPlaces() {
    const query = $("placeQuery").value.trim();
    const results = $("placeResults");
    if (query.length < 2) {
      results.innerHTML = "";
      return;
    }
    const places = await api.search(query);
    results.innerHTML = "";
    for (const place of places.slice(0, 8)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
      button.addEventListener("click", async () => {
        await setGlobal({ place });
        $("placeResults").innerHTML = "";
        $("placeQuery").value = "";
      });
      results.appendChild(button);
    }
  }

  $("placeQuery").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchPlaces, 350);
  });

  $("placeClear").addEventListener("click", () => setGlobal({ place: null }));

  $("refresh").addEventListener("click", () => api.refresh());
  $("openApp").addEventListener("click", () => api.openApp());

  /* -------------------------------------------------------------- старт */

  R.setMessages(messages());
  syncControls();
  renderGallery();
  renderList();
})();
