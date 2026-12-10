package com.pohoda.weather.widget;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.Locale;

/**
 * Единое хранилище для виджетов: место, единицы, тема, язык и последний снимок
 * погоды. Приложение пушит сюда настройки через AndroidWidget.setPrefs(),
 * виджет живёт самостоятельно в лаунчере и читает только это.
 */
public final class WidgetPrefs {
    private static final String FILE = "pohoda_widgets";

    public static final String KEY_PLACE_NAME = "place_name";
    public static final String KEY_PLACE_ADMIN = "place_admin";
    public static final String KEY_PLACE_COUNTRY = "place_country";
    public static final String KEY_PLACE_LAT = "place_lat";
    public static final String KEY_PLACE_LON = "place_lon";
    public static final String KEY_TEMP_UNIT = "temp_unit";
    public static final String KEY_WIND_UNIT = "wind_unit";
    public static final String KEY_PRESSURE_UNIT = "pressure_unit";
    public static final String KEY_PRECIP_UNIT = "precip_unit";
    public static final String KEY_LOCALE = "locale";
    public static final String KEY_THEME_ID = "theme_id";
    public static final String KEY_THEME_MODE = "theme_mode";
    public static final String KEY_SCHEME = "scheme";
    public static final String KEY_PALETTE_BG = "palette_bg";
    public static final String KEY_PALETTE_CARD = "palette_card";
    public static final String KEY_PALETTE_ACCENT = "palette_accent";
    public static final String KEY_PALETTE_LINE = "palette_line";
    public static final String KEY_SNAPSHOT = "snapshot";
    public static final String KEY_SNAPSHOT_AT = "snapshot_at";

    private static final String KEY_STYLE_PREFIX = "style_";
    private static final String KEY_LAST_FETCH = "last_fetch";

    private WidgetPrefs() {}

    public static SharedPreferences prefs(Context context) {
        return context.getApplicationContext()
                .getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    public static String placeName(Context context) {
        return prefs(context).getString(KEY_PLACE_NAME, "Київ");
    }

    public static double placeLat(Context context) {
        return Double.longBitsToDouble(prefs(context).getLong(KEY_PLACE_LAT, Double.doubleToLongBits(50.4501)));
    }

    public static double placeLon(Context context) {
        return Double.longBitsToDouble(prefs(context).getLong(KEY_PLACE_LON, Double.doubleToLongBits(30.5234)));
    }

    public static void setPlace(Context context, String name, String admin, String country, double lat, double lon) {
        prefs(context).edit()
                .putString(KEY_PLACE_NAME, name)
                .putString(KEY_PLACE_ADMIN, admin)
                .putString(KEY_PLACE_COUNTRY, country)
                .putLong(KEY_PLACE_LAT, Double.doubleToLongBits(lat))
                .putLong(KEY_PLACE_LON, Double.doubleToLongBits(lon))
                .apply();
    }

    public static String tempUnit(Context context) {
        return prefs(context).getString(KEY_TEMP_UNIT, "c");
    }

    /** Язык интерфейса виджета: из приложения, иначе язык системы. */
    public static String locale(Context context) {
        String stored = prefs(context).getString(KEY_LOCALE, null);
        if (stored != null && !stored.isEmpty()) return stored;
        String lang = Locale.getDefault().getLanguage();
        return WidgetStrings.supports(lang) ? lang : "en";
    }

    public static String snapshot(Context context) {
        return prefs(context).getString(KEY_SNAPSHOT, null);
    }

    public static long snapshotAt(Context context) {
        return prefs(context).getLong(KEY_SNAPSHOT_AT, 0L);
    }

    public static void saveSnapshot(Context context, String json) {
        prefs(context).edit()
                .putString(KEY_SNAPSHOT, json)
                .putLong(KEY_SNAPSHOT_AT, System.currentTimeMillis())
                .apply();
    }

    public static int style(Context context, int appWidgetId) {
        return prefs(context).getInt(KEY_STYLE_PREFIX + appWidgetId, 1);
    }

    public static void setStyle(Context context, int appWidgetId, int style) {
        prefs(context).edit().putInt(KEY_STYLE_PREFIX + appWidgetId, style).apply();
    }

    public static void removeStyle(Context context, int appWidgetId) {
        prefs(context).edit().remove(KEY_STYLE_PREFIX + appWidgetId).apply();
    }

    public static long lastFetch(Context context) {
        return prefs(context).getLong(KEY_LAST_FETCH, 0L);
    }

    public static void setLastFetch(Context context, long at) {
        prefs(context).edit().putLong(KEY_LAST_FETCH, at).apply();
    }
}
