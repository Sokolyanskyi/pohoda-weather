"use client";

/**
 * Мост к Android-оболочке: статус-бар под текущую тему и аппаратная «назад».
 *
 * В браузере всё молчит: плагины грузятся динамически и только при наличии
 * Capacitor. Навигация у приложения одна (экранов нет), поэтому «назад»
 * закрывает приложение, но сначала отдаёт ход открытому модальному окну.
 */
import { useEffect } from "react";
import { usePrefs } from "@/lib/client/prefs";
import { THEME_META, type ThemeId } from "@/lib/theme";

function isNative(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
  );
}

export function NativeShell() {
  const { prefs } = usePrefs();

  // Статус-бар и навигационная панель в цвет фона темы, иконки — по контрасту.
  useEffect(() => {
    if (!isNative()) return;
    const bg = THEME_META[prefs.theme as ThemeId]?.barColor;
    if (!bg) return;
    const light = luminance(bg) > 0.6;
    // Navigation bar (the bottom system bar): native bridge from MainActivity.
    const bridge = (
      window as {
        AndroidTheme?: { setNavigationBar?: (color: string, lightIcons: boolean) => void };
      }
    ).AndroidTheme;
    bridge?.setNavigationBar?.(bg, light);
    void (async () => {
      try {
        const { StatusBar, Style } = await import("@capacitor/status-bar");
        await StatusBar.setBackgroundColor({ color: bg });
        await StatusBar.setStyle({ style: light ? Style.Light : Style.Dark });
      } catch {
        // Плагина нет — оставляем системный вид.
      }
    })();
  }, [prefs.theme]);

  // «Назад»: сначала закрываем верхнее окно (модалка ловит Escape), потом
  // выходим из приложения. Ждём колбэк из нативного слоя — он приходит только
  // когда слушатели уже зарегистрированы, поэтому ответ отдаём асинхронно.
  useEffect(() => {
    if (!isNative()) return;
    let remove: (() => void) | null = null;
    let alive = true;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ register?: () => void }>).detail;
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
      if (dialog) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return;
      }
      detail?.register?.();
      void (async () => {
        const { App } = await import("@capacitor/app").catch(() => ({ App: null }));
        if (App) void App.exitApp();
      })();
    };
    document.addEventListener("backbutton", handler);
    void (async () => {
      try {
        const { App } = await import("@capacitor/app");
        // Пустой обработчик нужен, чтобы плагин не отпускал кнопку системе.
        const listener = await App.addListener("backButton", () => void 0);
        if (!alive) return;
        remove = () => void listener.remove();
      } catch {
        // Без плагина системная кнопка просто отдаёт историю браузеру.
      }
    })();
    return () => {
      alive = false;
      document.removeEventListener("backbutton", handler);
      remove?.();
    };
  }, []);

  return null;
}

/** Относительная яркость #rrggbb — нужна только чтобы выбрать светлые или тёмные иконки. */
function luminance(hex: string): number {
  const value = hex.replace("#", "");
  if (value.length !== 6) return 0;
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
