package com.pohoda.weather.widget;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Чтение компактного снимка погоды, который пишет WeatherFetcher. */
public final class WidgetSnapshot {
    public final JSONObject root;
    public final JSONObject now;
    public final JSONArray hourly;
    public final JSONArray daily;

    private WidgetSnapshot(JSONObject root) {
        this.root = root;
        this.now = root.optJSONObject("now");
        this.hourly = root.optJSONArray("hourly");
        this.daily = root.optJSONArray("daily");
    }

    public static WidgetSnapshot load(Context context) {
        String raw = WidgetPrefs.snapshot(context);
        if (raw == null || raw.isEmpty()) return null;
        try {
            return new WidgetSnapshot(new JSONObject(raw));
        } catch (JSONException ignored) {
            return null;
        }
    }

    public String placeName() {
        JSONObject place = root.optJSONObject("place");
        return place == null ? "" : place.optString("name", "");
    }

    public String placeCountry() {
        JSONObject place = root.optJSONObject("place");
        return place == null ? "" : place.optString("country", "");
    }

    public String timezone() {
        return root.optString("tz", "UTC");
    }

    public long updated() {
        return root.optLong("updated", 0L);
    }

    public double nowDouble(String key) {
        return now == null ? Double.NaN : now.optDouble(key, Double.NaN);
    }

    public int nowInt(String key) {
        return now == null ? 0 : now.optInt(key, 0);
    }

    public String nowTime() {
        return now == null ? "" : now.optString("time", "");
    }

    public String kind() {
        return WeatherCode.kind(nowInt("code"));
    }

    public boolean isDay() {
        return now == null || now.optBoolean("day", true);
    }

    public JSONObject hour(int index) {
        if (hourly == null || index < 0 || index >= hourly.length()) return null;
        return hourly.optJSONObject(index);
    }

    public int hourCount() {
        return hourly == null ? 0 : hourly.length();
    }

    public JSONObject day(int index) {
        if (daily == null || index < 0 || index >= daily.length()) return null;
        return daily.optJSONObject(index);
    }

    public int dayCount() {
        return daily == null ? 0 : daily.length();
    }

    public JSONObject today() {
        return day(0);
    }
}
