package com.pohoda.weather.widget;

import com.pohoda.weather.R;

/**
 * WMO-код из Open-Meteo -> состояние -> ресурсы текста и иконки.
 * Таблица повторяет lib/weather/kind.ts приложения один в один.
 */
public final class WeatherCode {
    private WeatherCode() {}

    public static String kind(int code) {
        switch (code) {
            case 0: return "clear";
            case 1: case 2: return "partly";
            case 3: return "overcast";
            case 45: case 48: return "fog";
            case 51: case 53: case 55: return "drizzle";
            case 56: case 57: return "sleet";
            case 61: case 63: return "rain";
            case 65: return "heavy-rain";
            case 66: case 67: return "sleet";
            case 71: case 73: case 75: case 77: return "snow";
            case 80: case 81: return "rain";
            case 82: return "heavy-rain";
            case 85: case 86: return "snow";
            case 95: return "thunder";
            case 96: case 99: return "hail";
            default: return "cloudy";
        }
    }

    public static int kindRes(String kind) {
        if (kind == null) return R.string.w_cond_cloudy;
        switch (kind) {
            case "clear": return R.string.w_cond_clear;
            case "partly": return R.string.w_cond_partly;
            case "cloudy": return R.string.w_cond_cloudy;
            case "overcast": return R.string.w_cond_overcast;
            case "fog": return R.string.w_cond_fog;
            case "drizzle": return R.string.w_cond_drizzle;
            case "rain": return R.string.w_cond_rain;
            case "heavy-rain": return R.string.w_cond_heavy_rain;
            case "snow": return R.string.w_cond_snow;
            case "sleet": return R.string.w_cond_sleet;
            case "thunder": return R.string.w_cond_thunder;
            case "hail": return R.string.w_cond_hail;
            default: return R.string.w_cond_cloudy;
        }
    }

    public static int iconRes(String kind, boolean day) {
        if (kind == null) kind = "cloudy";
        switch (kind) {
            case "clear": return day ? R.drawable.wx_clear_day : R.drawable.wx_clear_night;
            case "partly": return day ? R.drawable.wx_partly_day : R.drawable.wx_partly_night;
            case "overcast": return R.drawable.wx_overcast;
            case "fog": return R.drawable.wx_fog;
            case "drizzle": return R.drawable.wx_drizzle;
            case "rain": return R.drawable.wx_rain;
            case "heavy-rain": return R.drawable.wx_heavy_rain;
            case "snow": return R.drawable.wx_snow;
            case "sleet": return R.drawable.wx_sleet;
            case "thunder": return R.drawable.wx_thunder;
            case "hail": return R.drawable.wx_hail;
            case "cloudy":
            default: return R.drawable.wx_cloudy;
        }
    }

    /** Лунная иконка для ночных виджетов. */
    public static int moonRes() {
        return R.drawable.wx_clear_night;
    }
}
