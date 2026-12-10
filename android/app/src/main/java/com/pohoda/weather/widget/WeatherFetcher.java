package com.pohoda.weather.widget;

import android.content.Context;
import android.net.Uri;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Погода для виджетов напрямую с Open-Meteo (как в приложении): тот же набор
 * параметров, те же поля. Результат нормализуется в компактный снимок, который
 * читают все 15 виджетов, поэтому рендер не зависит от формата провайдера.
 */
public final class WeatherFetcher {
    private static final String TAG = "PohodaWidget";
    private static final String FORECAST = "https://api.open-meteo.com/v1/forecast";
    private static final String GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

    private WeatherFetcher() {}

    /** Поиск города для экрана настройки виджета. */
    public static List<WidgetPlace> search(Context context, String query) throws IOException, JSONException {
        List<WidgetPlace> places = new ArrayList<>();
        if (query == null || query.trim().isEmpty()) return places;
        Uri uri = Uri.parse(GEOCODE).buildUpon()
                .appendQueryParameter("name", query.trim())
                .appendQueryParameter("count", "6")
                .appendQueryParameter("language", WidgetPrefs.locale(context))
                .appendQueryParameter("format", "json")
                .build();
        JSONObject payload = new JSONObject(get(uri.toString()));
        JSONArray results = payload.optJSONArray("results");
        if (results == null) return places;
        for (int i = 0; i < results.length(); i += 1) {
            JSONObject item = results.getJSONObject(i);
            places.add(new WidgetPlace(
                    item.optString("name"),
                    item.optString("admin1", ""),
                    item.optString("country", ""),
                    item.optDouble("latitude", 0),
                    item.optDouble("longitude", 0)));
        }
        return places;
    }

    /** Скачивает прогноз для сохранённого места и возвращает нормализованный снимок. */
    public static JSONObject fetch(Context context) throws IOException, JSONException {
        Uri uri = Uri.parse(FORECAST).buildUpon()
                .appendQueryParameter("latitude", String.valueOf(WidgetPrefs.placeLat(context)))
                .appendQueryParameter("longitude", String.valueOf(WidgetPrefs.placeLon(context)))
                .appendQueryParameter("current", "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m")
                .appendQueryParameter("hourly", "temperature_2m,precipitation_probability,precipitation,weather_code,is_day,uv_index")
                .appendQueryParameter("daily", "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant")
                .appendQueryParameter("timezone", "auto")
                .appendQueryParameter("forecast_days", "7")
                .build();
        JSONObject payload = new JSONObject(get(uri.toString()));
        return normalize(context, payload);
    }

    static JSONObject normalize(Context context, JSONObject payload) throws JSONException {
        JSONObject current = payload.optJSONObject("current");
        JSONObject hourly = payload.optJSONObject("hourly");
        JSONObject daily = payload.optJSONObject("daily");
        JSONArray hourlyTimes = hourly == null ? null : hourly.optJSONArray("time");
        String nowLocal = current == null ? "" : current.optString("time", "");

        int start = 0;
        if (hourlyTimes != null && nowLocal.length() >= 13) {
            String key = nowLocal.substring(0, 13);
            for (int i = 0; i < hourlyTimes.length(); i += 1) {
                if (hourlyTimes.optString(i).startsWith(key)) {
                    start = i;
                    break;
                }
            }
        }

        JSONObject now = new JSONObject();
        now.put("time", nowLocal);
        now.put("temp", round1(current == null ? 0 : current.optDouble("temperature_2m", 0)));
        now.put("feels", optional(current, "apparent_temperature"));
        now.put("code", current == null ? 0 : current.optInt("weather_code", 0));
        now.put("day", current == null || current.optInt("is_day", 1) == 1);
        now.put("hum", optional(current, "relative_humidity_2m"));
        now.put("press", optional(current, "pressure_msl"));
        now.put("wind", optional(current, "wind_speed_10m"));
        now.put("gust", optional(current, "wind_gusts_10m"));
        now.put("dir", optional(current, "wind_direction_10m"));
        now.put("precip", optional(current, "precipitation"));
        now.put("cloud", optional(current, "cloud_cover"));
        now.put("uv", hourly == null ? JSONObject.NULL : optionalAt(hourly.optJSONArray("uv_index"), start));

        double humidity = now.optDouble("hum", Double.NaN);
        now.put("dew", Double.isNaN(humidity)
                ? JSONObject.NULL
                : round1(dewPoint(now.optDouble("temp", 0), humidity)));

        JSONArray hours = new JSONArray();
        if (hourly != null && hourlyTimes != null) {
            for (int i = start; i < hourlyTimes.length() && hours.length() < 24; i += 1) {
                JSONObject hour = new JSONObject();
                hour.put("t", hourlyTimes.optString(i));
                hour.put("temp", round1(arrDouble(hourly, "temperature_2m", i)));
                hour.put("code", arrInt(hourly, "weather_code", i));
                hour.put("pop", arrInt(hourly, "precipitation_probability", i, -1));
                hour.put("precip", arrDouble(hourly, "precipitation", i));
                hour.put("day", arrInt(hourly, "is_day", i, 1) == 1);
                hours.put(hour);
            }
        }

        JSONArray days = new JSONArray();
        JSONArray dailyTimes = daily == null ? null : daily.optJSONArray("time");
        if (daily != null && dailyTimes != null) {
            for (int i = 0; i < dailyTimes.length() && days.length() < 7; i += 1) {
                JSONObject day = new JSONObject();
                day.put("d", dailyTimes.optString(i));
                day.put("code", arrInt(daily, "weather_code", i));
                day.put("max", round1(arrDouble(daily, "temperature_2m_max", i)));
                day.put("min", round1(arrDouble(daily, "temperature_2m_min", i)));
                day.put("pop", arrInt(daily, "precipitation_probability_max", i, -1));
                day.put("precip", arrDouble(daily, "precipitation_sum", i));
                day.put("sunrise", arrString(daily, "sunrise", i));
                day.put("sunset", arrString(daily, "sunset", i));
                day.put("uv", arrDouble(daily, "uv_index_max", i));
                day.put("wind", arrDouble(daily, "wind_speed_10m_max", i));
                day.put("gust", arrDouble(daily, "wind_gusts_10m_max", i));
                day.put("dir", arrDouble(daily, "wind_direction_10m_dominant", i));
                days.put(day);
            }
        }

        JSONObject place = new JSONObject();
        place.put("name", WidgetPrefs.placeName(context));
        place.put("admin", prefsString(context, WidgetPrefs.KEY_PLACE_ADMIN));
        place.put("country", prefsString(context, WidgetPrefs.KEY_PLACE_COUNTRY));
        place.put("lat", WidgetPrefs.placeLat(context));
        place.put("lon", WidgetPrefs.placeLon(context));

        JSONObject root = new JSONObject();
        root.put("v", 1);
        root.put("place", place);
        root.put("tz", payload.optString("timezone", "UTC"));
        root.put("offset", payload.optInt("utc_offset_seconds", 0));
        root.put("updated", System.currentTimeMillis());
        root.put("now", now);
        root.put("hourly", hours);
        root.put("daily", days);
        return root;
    }

    private static String prefsString(Context context, String key) {
        String value = WidgetPrefs.prefs(context).getString(key, "");
        return value == null ? "" : value;
    }

    private static Object optional(JSONObject object, String name) throws JSONException {
        if (object == null || object.isNull(name)) return JSONObject.NULL;
        return object.optDouble(name);
    }

    private static Object optionalAt(JSONArray array, int index) throws JSONException {
        if (array == null || index < 0 || index >= array.length() || array.isNull(index)) {
            return JSONObject.NULL;
        }
        return array.optDouble(index);
    }

    private static double round1(double value) {
        return Math.round(value * 10d) / 10d;
    }

    /** Точка росы по Магнусу, как в приложении. */
    private static double dewPoint(double temp, double humidity) {
        double a = 17.27;
        double b = 237.7;
        double alpha = a * temp / (b + temp) + Math.log(Math.max(1, humidity) / 100.0);
        return b * alpha / (a - alpha);
    }

    private static JSONArray array(JSONObject object, String key) {
        return object == null ? null : object.optJSONArray(key);
    }

    private static double arrDouble(JSONObject object, String key, int index) {
        JSONArray array = array(object, key);
        return array == null ? 0 : array.optDouble(index, 0);
    }

    private static int arrInt(JSONObject object, String key, int index) {
        return arrInt(object, key, index, 0);
    }

    private static int arrInt(JSONObject object, String key, int index, int fallback) {
        JSONArray array = array(object, key);
        if (array == null || index < 0 || index >= array.length() || array.isNull(index)) return fallback;
        return array.optInt(index, fallback);
    }

    private static String arrString(JSONObject object, String key, int index) {
        JSONArray array = array(object, key);
        if (array == null || index < 0 || index >= array.length() || array.isNull(index)) return "";
        return array.optString(index, "");
    }

    static String get(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(12_000);
        connection.setReadTimeout(15_000);
        connection.setRequestProperty("User-Agent", "PohodaWidget/1.0 (Android)");
        try {
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
            try (InputStream in = connection.getInputStream();
                 ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int read;
                while ((read = in.read(buffer)) > 0) out.write(buffer, 0, read);
                return out.toString(StandardCharsets.UTF_8.name());
            }
        } finally {
            connection.disconnect();
        }
    }
}
