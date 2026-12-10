package com.pohoda.weather.widget;

import android.content.Context;
import android.graphics.Color;

/**
 * Палитра виджета. Приложение присылает цвета активной темы (bg/card/accent/line),
 * поэтому виджет выглядит как выбранная тема, а не как один зашитый цвет.
 */
public final class WidgetPalette {
    public final boolean dark;
    public final int bg;
    public final int card;
    public final int text;
    public final int muted;
    public final int accent;
    public final int line;

    private WidgetPalette(boolean dark, int bg, int card, int text, int muted, int accent, int line) {
        this.dark = dark;
        this.bg = bg;
        this.card = card;
        this.text = text;
        this.muted = muted;
        this.accent = accent;
        this.line = line;
    }

    public static WidgetPalette load(Context context) {
        android.content.SharedPreferences prefs = WidgetPrefs.prefs(context);
        String mode = prefs.getString(WidgetPrefs.KEY_THEME_MODE, "");
        boolean dark;
        if ("dark".equals(mode) || "light".equals(mode)) {
            dark = "dark".equals(mode);
        } else if ("auto".equals(mode)) {
            int uiMode = context.getResources().getConfiguration().uiMode
                    & android.content.res.Configuration.UI_MODE_NIGHT_MASK;
            dark = uiMode == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        } else {
            dark = !"light".equals(prefs.getString(WidgetPrefs.KEY_SCHEME, "dark"));
        }
        int bg = parse(prefs.getString(WidgetPrefs.KEY_PALETTE_BG, null), dark ? 0xFF070C18 : 0xFFEEF3FA);
        int card = parse(prefs.getString(WidgetPrefs.KEY_PALETTE_CARD, null), dark ? 0xFF101A2C : 0xFFFFFFFF);
        int accent = parse(prefs.getString(WidgetPrefs.KEY_PALETTE_ACCENT, null), dark ? 0xFF818CF8 : 0xFF2563EB);
        int line = parse(prefs.getString(WidgetPrefs.KEY_PALETTE_LINE, null), dark ? 0xFF22304D : 0xFFD7E2F2);
        int text = dark ? 0xFFE8EEFC : 0xFF0F1B2D;
        int muted = dark ? 0xFF94A3C4 : 0xFF55637A;
        return new WidgetPalette(dark, bg, card, text, muted, accent, line);
    }

    /** Цвет акцента с прозрачностью 0..255. */
    public int accent(int alpha) {
        return Color.argb(alpha, Color.red(accent), Color.green(accent), Color.blue(accent));
    }

    public int text(int alpha) {
        return Color.argb(alpha, Color.red(text), Color.green(text), Color.blue(text));
    }

    public static int parse(String hex, int fallback) {
        if (hex == null || hex.isEmpty()) return fallback;
        try {
            return Color.parseColor(hex);
        } catch (IllegalArgumentException ignored) {
            return fallback;
        }
    }
}
