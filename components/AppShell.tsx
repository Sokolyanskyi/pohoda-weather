"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { PrefsProvider, usePrefs } from "@/lib/client/prefs";
import { NativeShell } from "./NativeShell";
import { useWeather } from "@/lib/client/use-weather";
import { REPO_URL } from "@/lib/config";
import { errorMessage, type MessageKey } from "@/lib/i18n";
import { placeLabel } from "@/lib/places";
import { formatTemp } from "@/lib/format";
import { formatTime } from "@/lib/time";
import type { TabId } from "@/lib/types";
import { TABS, swipeTab } from "@/lib/client/swipe";
import { PROVIDER_MAP } from "@/lib/weather/providers";
import { PlaceDialog } from "./PlaceDialog";
import { SettingsDialog } from "./SettingsDialog";
import { Toast } from "./Toast";
import { WeatherScene } from "./WeatherScene";
import { MonthView } from "./views/MonthView";
import { TodayView } from "./views/TodayView";
import { WeekView } from "./views/WeekView";

// A swipe that starts inside a horizontally scrollable strip (hourly cards, week
// chart) belongs to that strip, not to tab navigation.
function inHorizontalScroller(target: EventTarget | null): boolean {
  let node = target instanceof Element ? target : null;
  while (node) {
    if (node.scrollWidth > node.clientWidth) {
      const overflowX = getComputedStyle(node).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") return true;
    }
    node = node.parentElement;
  }
  return false;
}

function Shell() {
  const { prefs, ready, iconPack, t, update, setPlace } = usePrefs();
  const { data, error, loading, refreshing, refresh } = useWeather(prefs, ready);
  const [tab, setTab] = useState<TabId>("today");
  const tabRef = useRef<TabId>(tab);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "ok" | "error" } | null>(null);
  const [pull, setPull] = useState(0);
  const appRef = useRef<HTMLDivElement>(null);
  const pullStart = useRef<number | null>(null);
  const pullValue = useRef(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swipeLast = useRef<{ x: number; y: number } | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const setPullValue = (value: number) => {
    pullValue.current = value;
    setPull(value);
  };

  // Tab switches cross-slide through the View Transitions API: the browser
  // animates composited snapshots, so heavy views never stutter mid-gesture.
  const goToTab = useCallback(
    (next: TabId) => {
      const current = tabRef.current;
      if (next === current) return;
      const apply = () => {
        tabRef.current = next;
        setTab(next);
      };
      if (prefs.motion === "off" || typeof document.startViewTransition !== "function") {
        apply();
        return;
      }
      // After the first transition the mount animation must not replay: its
      // first frame (opacity 0) would be captured into the new snapshot.
      document.documentElement.dataset.vt = "1";
      document.documentElement.dataset.slide =
        TABS.indexOf(next) > TABS.indexOf(current) ? "next" : "prev";
      document.startViewTransition(() => flushSync(apply));
    },
    [prefs.motion],
  );

  const providerName = useMemo(() => {
    if (!data) return "";
    const meta = PROVIDER_MAP[data.provider];
    return `${meta.name} · ${meta.model}`;
  }, [data]);

  const showError = Boolean(error) && !data;
  const stale = Boolean(error) && Boolean(data);

  // The motion preference also covers portaled dialogs, so it lives on <html>.
  useEffect(() => {
    document.documentElement.setAttribute("data-motion", prefs.motion);
  }, [prefs.motion]);

  // Offline shell: register the service worker in production builds only, so
  // it never fights the dev server's live reload.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  // Pull-to-refresh and tab swipes share one touch listener: the refresh icon
  // was the only way to reload, and vertical vs horizontal gestures must not
  // fight over the same touch.
  useEffect(() => {
    const node = appRef.current;
    if (!node) return;
    const onStart = (event: TouchEvent) => {
      swipeStart.current = null;
      if (event.touches.length !== 1 || document.querySelector('[role="dialog"]')) {
        pullStart.current = null;
        return;
      }
      const touch = event.touches[0];
      if (!inHorizontalScroller(event.target)) {
        swipeStart.current = { x: touch.clientX, y: touch.clientY };
        swipeLast.current = swipeStart.current;
      }
      pullStart.current = window.scrollY > 0 ? null : touch.clientY;
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (swipeStart.current && touch) swipeLast.current = { x: touch.clientX, y: touch.clientY };
      if (pullStart.current === null) return;
      if (window.scrollY > 0) {
        pullStart.current = null;
        setPullValue(0);
        return;
      }
      const delta = touch.clientY - pullStart.current;
      setPullValue(delta > 0 ? Math.min(72, delta * 0.5) : 0);
    };
    const onEnd = () => {
      const start = swipeStart.current;
      const last = swipeLast.current;
      swipeStart.current = null;
      swipeLast.current = null;
      if (start && last) {
        goToTab(swipeTab(tabRef.current, last.x - start.x, last.y - start.y));
      }
      if (pullStart.current === null) return;
      pullStart.current = null;
      if (pullValue.current >= 56) refresh();
      setPullValue(0);
    };
    node.addEventListener("touchstart", onStart, { passive: true });
    node.addEventListener("touchmove", onMove, { passive: true });
    node.addEventListener("touchend", onEnd);
    node.addEventListener("touchcancel", onEnd);
    return () => {
      node.removeEventListener("touchstart", onStart);
      node.removeEventListener("touchmove", onMove);
      node.removeEventListener("touchend", onEnd);
      node.removeEventListener("touchcancel", onEnd);
    };
  }, [refresh, goToTab]);

  // Roving tabindex for the tab strip: arrows, Home and End move between tabs.
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = TABS.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    goToTab(TABS[next]);
    tabRefs.current[next]?.focus();
  };

  useEffect(() => {
    if (!data) return;
    const time = formatTime(data.fetchedAt, data.timezone, prefs.locale);
    document.title = `${formatTemp(data.current.temperature, prefs.temperature, prefs.locale, {
      withUnit: false,
    })} ${placeLabel(data.place)} · Pohoda`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", `${t("app.description")} ${time}`);
  }, [data, prefs.locale, prefs.temperature, t]);

  useEffect(() => {
    if (!error) return;
    setToast({ message: errorMessage(prefs.locale, error), tone: "error" });
  }, [error, prefs.locale]);

  const onSelectPlace = useCallback(
    (place: Parameters<typeof setPlace>[0]) => {
      setPlace(place);
      setPlaceOpen(false);
      setToast({ message: t("refresh.done"), tone: "ok" });
    },
    [setPlace, t],
  );

  const sceneKind = data?.current.kind ?? "partly";
  const sceneDay = data?.current.isDay ?? true;
  const view = data
    ? tab === "today"
      ? <TodayView snapshot={data} />
      : tab === "week"
        ? <WeekView snapshot={data} />
        : <MonthView snapshot={data} />
    : null;

  return (
    <div className="app" ref={appRef}>
      <WeatherScene kind={sceneKind} isDay={sceneDay} motion={prefs.motion} />

      <div className="shell">
        {pull > 0 ? (
          <div className="pull-indicator" style={{ height: pull }} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              style={{ transform: `rotate(${Math.min(180, pull * 3)}deg)` }}
            >
              <path d="M20 11a8 8 0 1 0-2.3 6.4" />
              <path d="M20 5v6h-6" />
            </svg>
          </div>
        ) : null}
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32">
                <circle cx="12" cy="12" r="6" />
                <path d="M22 25a6 6 0 0 0 .8-11.9A8 8 0 0 0 7.6 15 5 5 0 0 0 9 25Z" />
              </svg>
            </span>
            <span className="brand-text">
              <strong>Pohoda</strong>
              <small>{t("app.tagline")}</small>
            </span>
          </div>

          <div className="place-wrap">
            <button
              type="button"
              className="place-pill"
              onClick={() => setPlacesOpen((open) => !open)}
              aria-expanded={placesOpen}
              aria-label={t("header.place")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" />
                <circle cx="12" cy="10" r="2.6" />
              </svg>
              <span className="place-name">{data?.place.name ?? prefs.place.name}</span>
              <svg className="pill-caret" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {placesOpen ? (
              <>
                <button
                  type="button"
                  className="menu-backdrop"
                  aria-hidden="true"
                  tabIndex={-1}
                  onPointerDown={() => setPlacesOpen(false)}
                  onClick={() => setPlacesOpen(false)}
                />
                <div className="place-menu" role="menu" aria-label={t("header.place")}>
                  {prefs.places.map((place) => {
                    const active = place.id === (data?.place.id ?? prefs.place.id);
                    return (
                      <button
                        key={place.id}
                        type="button"
                        role="menuitem"
                        className={active ? "place-item is-active" : "place-item"}
                        onClick={() => {
                          onSelectPlace(place);
                          setPlacesOpen(false);
                        }}
                      >
                        {placeLabel(place)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="menuitem"
                    className="place-item place-more"
                    onClick={() => {
                      setPlacesOpen(false);
                      setPlaceOpen(true);
                    }}
                  >
                    {t("header.place")}
                  </button>
                </div>
              </>
            ) : null}
          </div>

          <nav className="tabs" role="tablist" aria-label={t("a11y.tabs")}>
            {TABS.map((id, index) => (
              <button
                key={id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`panel-${id}`}
                tabIndex={tab === id ? 0 : -1}
                onKeyDown={(event) => onTabKey(event, index)}
                className={tab === id ? "tab is-active" : "tab"}
                onClick={() => goToTab(id)}
              >
                {t(`tab.${id}` as MessageKey)}
              </button>
            ))}
          </nav>

          <div className="top-actions">
            <button
              type="button"
              className={refreshing ? "icon-btn is-spinning" : "icon-btn"}
              onClick={() => refresh()}
              aria-label={t("a11y.refresh")}
              title={t("header.refresh")}
              disabled={refreshing || !data}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 11a8 8 0 1 0-2.3 6.4" />
                <path d="M20 5v6h-6" />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("header.settings")}
              title={t("header.settings")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
              </svg>
            </button>
          </div>
        </header>

        <main className="content" aria-busy={refreshing}>
          {stale ? (
            <div className="banner banner-warn" role="status">
              <span>{t("hero.stale")}</span>
              <button type="button" className="link" onClick={() => refresh()}>
                {t("common.retry")}
              </button>
            </div>
          ) : null}

          {showError ? (
            <section className="card error-card" role="alert">
              <div className="error-art" aria-hidden="true">
                <svg viewBox="0 0 64 64">
                  <circle cx="24" cy="22" r="9" />
                  <path d="M44 46a10 10 0 0 0 1.2-19.9A13 13 0 0 0 19 28a8.5 8.5 0 0 0 2.3 18Z" />
                  <path d="M32 34v10M32 50v.5" />
                </svg>
              </div>
              <h1>{t("error.title")}</h1>
              <p>{errorMessage(prefs.locale, error)}</p>
              <div className="error-actions">
                <button type="button" className="btn btn-primary" onClick={() => refresh()}>
                  {t("common.retry")}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setSettingsOpen(true)}>
                  {t("common.settings")}
                </button>
              </div>
            </section>
          ) : null}

          {loading && !data ? (
            <div className="skeleton" aria-busy="true" aria-label={t("common.loading")}>
              <div className="sk-hero">
                <span className="sk-line w40" />
                <span className="sk-line w20 tall" />
                <span className="sk-line w30" />
                <span className="sk-line w60" />
              </div>
              <div className="sk-row">
                {Array.from({ length: 6 }, (_, index) => (
                  <span className="sk-card" key={index} />
                ))}
              </div>
              <p className="sk-caption">
                {t("loader.title")} <small>{t("loader.text")}</small>
              </p>
            </div>
          ) : null}

          {view ? (
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
              {view}
            </div>
          ) : null}
        </main>

        <footer className="footer">
          <div>
            <strong>{data ? providerName : t("app.name")}</strong>
            <span>
              {data
                ? t("footer.updated", {
                    time: formatTime(data.fetchedAt, data.timezone, prefs.locale),
                  })
                : t("footer.local")}
            </span>
          </div>
          <div className="footer-links">
            <span>{t("footer.local")}</span>
            <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
              GitHub
            </a>
          </div>
        </footer>
      </div>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenPlace={() => {
          setSettingsOpen(false);
          setPlaceOpen(true);
        }}
        kind={data?.current.kind ?? "partly"}
        isDay={data?.current.isDay ?? true}
      />
      <PlaceDialog
        open={placeOpen}
        onClose={() => setPlaceOpen(false)}
        onSelect={onSelectPlace}
      />
      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone ?? "ok"}
        onDone={() => setToast(null)}
      />

    </div>
  );
}

export function AppShell() {
  return (
    <PrefsProvider>
      <NativeShell />
      <Shell />
    </PrefsProvider>
  );
}
