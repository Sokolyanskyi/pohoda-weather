package com.pohoda.weather.widget;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Мост из приложения в виджеты: приложение присылает место, единицы, язык и
 * цвета активной темы, чтобы виджет не дублировал настройки у себя.
 */
public final class WidgetBridge {
    private WidgetBridge() {}

    public static void applyPrefs(Context context, String json) {
        try {
            JSONObject data = new JSONObject(json);
            JSONObject place = data.optJSONObject("place");
            if (place != null) {
                WidgetPrefs.setPlace(
                        context,
                        place.optString("name", ""),
                        place.optString("admin1", ""),
                        place.optString("country", ""),
                        place.optDouble("lat", 50.4501),
                        place.optDouble("lon", 30.5234));
            }
            SharedPreferences.Editor editor = WidgetPrefs.prefs(context).edit();
            JSONObject theme = data.optJSONObject("theme");
            if (theme != null) {
                editor.putString(WidgetPrefs.KEY_THEME_ID, theme.optString("id", "midnight"));
                editor.putString(WidgetPrefs.KEY_SCHEME, theme.optString("scheme", "dark"));
                editor.putString(WidgetPrefs.KEY_PALETTE_BG, theme.optString("bg", ""));
                editor.putString(WidgetPrefs.KEY_PALETTE_CARD, theme.optString("card", ""));
                editor.putString(WidgetPrefs.KEY_PALETTE_ACCENT, theme.optString("accent", ""));
                editor.putString(WidgetPrefs.KEY_PALETTE_LINE, theme.optString("line", ""));
            }
            if (data.has("locale")) editor.putString(WidgetPrefs.KEY_LOCALE, data.optString("locale"));
            if (data.has("tempUnit")) editor.putString(WidgetPrefs.KEY_TEMP_UNIT, data.optString("tempUnit"));
            if (data.has("windUnit")) editor.putString(WidgetPrefs.KEY_WIND_UNIT, data.optString("windUnit"));
            if (data.has("pressureUnit")) editor.putString(WidgetPrefs.KEY_PRESSURE_UNIT, data.optString("pressureUnit"));
            if (data.has("precipUnit")) editor.putString(WidgetPrefs.KEY_PRECIP_UNIT, data.optString("precipUnit"));
            editor.apply();
        } catch (JSONException ignored) {
            // кривой JSON от старой версии веба просто игнорируем
        }
    }
}
