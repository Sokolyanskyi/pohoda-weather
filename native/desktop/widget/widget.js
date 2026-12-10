/**
 * Окно одного виджета: получает снимок погоды из main-процесса, рисует свой вид
 * (render.js) и обновляет часы. Тап по часам открывает будильник, по дате —
 * календарь, по остальному — приложение Pohoda (как на Android).
 */
(async function () {
  "use strict";

  const api = window.pohoda;
  const params = new URLSearchParams(location.search);
  const widgetId = params.get("id") || "";
  const kind = Number(params.get("kind")) || 1;
  const root = document.getElementById("root");
  const render = window.PohodaRender;

  if (!api || !render) return;

  const assets = await api.assets();
  const init = await api.init();
  if (!init) return;

  document.getElementById("sprite").innerHTML = assets.icons || "";

  let units = init.units || {};
  let data = init.data || null;

  function language() {
    if (units.locale) return units.locale;
    const nav = (navigator.language || "en").slice(0, 2);
    return assets.i18n[nav] ? nav : "en";
  }

  function applyMessages() {
    render.setMessages(assets.i18n[language()] || assets.i18n.en || {});
  }

  let clockTimer = null;

  function clockText(part) {
    const date = new Date();
    const lang = language();
    if (part === "time") {
      return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(date);
    }
    if (part === "ampm") {
      return new Intl.DateTimeFormat(lang, { hour: "numeric", hour12: true })
        .formatToParts(date)
        .find((item) => item.type === "dayPeriod")?.value || "";
    }
    return "";
  }

  function tick() {
    root.querySelectorAll(".js-clock").forEach((el) => {
      el.textContent = clockText("time");
    });
    root.querySelectorAll(".js-ampm").forEach((el) => {
      el.textContent = clockText("ampm");
    });
    if (kind === 12) render.paint(root);
  }

  function draw() {
    applyMessages();
    render.mount(root, kind, { data, units }, { themes: assets.themes });
    tick();
    clearInterval(clockTimer);
    clockTimer = setInterval(tick, 1000);
  }

  draw();

  api.onData((payload) => {
    if (!payload || payload.id !== widgetId) return;
    units = payload.units || units;
    data = payload.data || null;
    draw();
  });

  root.addEventListener("click", (event) => {
    const target = event.target.closest("[data-tap]");
    if (target) {
      event.stopPropagation();
      const tap = target.dataset.tap;
      if (tap === "alarm") api.action("alarm");
      else if (tap === "calendar") api.action("calendar");
      else api.action("app");
      return;
    }
    api.action("app");
  });

  document.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    api.widgetMenu(widgetId);
  });
})();
