package com.pohoda.weather.widget;

import android.content.Context;

import com.pohoda.weather.R;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import android.graphics.Color;

/** Форматирование чисел, температур, времени и дат в языке приложения. */
public final class WidgetFormat {
    private WidgetFormat() {}

    private static Locale locale(Context context) {
        return new Locale(WidgetPrefs.locale(context));
    }

    public static boolean fahrenheit(Context context) {
        return "f".equals(WidgetPrefs.tempUnit(context));
    }

    public static double convert(Context context, double celsius) {
        return fahrenheit(context) ? (celsius * 9d) / 5d + 32d : celsius;
    }

    /** «−2°»: округлённое значение с настоящим минусом и знаком градуса. */
    public static String temp(Context context, double celsius) {
        if (Double.isNaN(celsius)) return "—";
        int value = (int) Math.round(convert(context, celsius));
        return (value < 0 ? "−" : "") + Math.abs(value) + "°";
    }

    public static String tempShort(Context context, double celsius) {
        if (Double.isNaN(celsius)) return "—";
        int value = (int) Math.round(convert(context, celsius));
        return (value < 0 ? "−" : "") + Math.abs(value);
    }

    public static String tempUnit(Context context) {
        return fahrenheit(context) ? "°F" : "°C";
    }

    /** «14:31» из локального ISO провайдера. */
    public static String hhmm(String localIso) {
        if (localIso == null || localIso.length() < 16) return "";
        return localIso.substring(11, 16);
    }

    // ---------------------------------------------------------------- осадки

    private static boolean precipInches(Context context) {
        return "in".equals(WidgetPrefs.prefs(context).getString(WidgetPrefs.KEY_PRECIP_UNIT, "mm"));
    }

    /** Миллиметры в выбранной единице, без подписи. */
    public static String precipNumber(Context context, double mm) {
        if (Double.isNaN(mm)) return "—";
        double value = precipInches(context) ? mm / 25.4 : mm;
        String text = value < 10
                ? String.format(locale(context), "%.1f", value)
                : String.valueOf(Math.round(value));
        return text;
    }

    /** «4,2 мм» / «0.16 in». */
    public static String precip(Context context, double mm) {
        if (Double.isNaN(mm)) return "—";
        return precipNumber(context, mm) + " " + precipUnit(context);
    }

    public static String precipUnit(Context context) {
        return precipInches(context) ? "in" : "mm";
    }

    /** Скорость «мм/ч» без числа, для подписи рядом с крупной цифрой. */
    public static String precipRateUnit(Context context) {
        return precipUnit(context) + "/" + WidgetStrings.get(context, R.string.w_hours);
    }

    /** Вид осадков по коду WMO: дождь, снег или мокрый снег. */
    public static int precipKindRes(int code) {
        switch (code) {
            case 71: case 73: case 75: case 77: case 85: case 86:
                return R.string.w_kind_snow;
            case 66: case 67: case 68: case 79: case 83: case 84:
                return R.string.w_kind_sleet;
            default:
                return R.string.w_kind_rain;
        }
    }

    /** Интенсивность по мм/ч: слабый, умеренный, сильный. */
    public static int intensityRes(double mmPerHour) {
        if (mmPerHour >= 4) return R.string.w_int_heavy;
        if (mmPerHour >= 1) return R.string.w_int_moderate;
        return R.string.w_int_light;
    }

    /** Час «14» из локального ISO. */
    public static String hourLabel(String localIso) {
        if (localIso == null || localIso.length() < 13) return "";
        return localIso.substring(11, 13);
    }

    /** «10.12» / «12/10» по локали. */
    public static String dayMonth(Context context, String dateKey) {
        Date date = parseDate(dateKey);
        if (date == null) return dateKey == null ? "" : dateKey;
        return new SimpleDateFormat("d MMM", locale(context)).format(date);
    }

    /** «ср» / «Wed». */
    public static String weekdayShort(Context context, String dateKey) {
        Date date = parseDate(dateKey);
        if (date == null) return "";
        String value = new SimpleDateFormat("EEE", locale(context)).format(date);
        return value.length() > 0 ? value.substring(0, 1).toUpperCase(locale(context)) + value.substring(1) : value;
    }

    /** «среда, 10 декабря» из локального ISO. */
    public static String fullDate(Context context, String localIso) {
        if (localIso == null || localIso.length() < 10) return "";
        Date date = parseDate(localIso.substring(0, 10));
        if (date == null) return "";
        return new SimpleDateFormat("EEEE, d MMMM", locale(context)).format(date);
    }

    public static String rain(int pop) {
        return pop < 0 ? "" : pop + "%";
    }

    public static String wind(Context context, double kmh) {
        if (Double.isNaN(kmh)) return "—";
        return windValue(context, kmh) + " " + windUnitLabel(context);
    }

    /** Только число скорости в выбранных единицах. */
    public static String windValue(Context context, double kmh) {
        if (Double.isNaN(kmh)) return "—";
        String unit = WidgetPrefs.prefs(context).getString(WidgetPrefs.KEY_WIND_UNIT, "kmh");
        if ("ms".equals(unit)) return String.valueOf(Math.round(kmh / 3.6));
        if ("mph".equals(unit)) return String.valueOf(Math.round(kmh * 0.621371));
        return String.valueOf(Math.round(kmh));
    }

    /** Подпись единицы скорости, локализованно. */
    public static String windUnitLabel(Context context) {
        String unit = WidgetPrefs.prefs(context).getString(WidgetPrefs.KEY_WIND_UNIT, "kmh");
        if ("ms".equals(unit)) return WidgetStrings.get(context, R.string.w_unit_ms);
        if ("mph".equals(unit)) return WidgetStrings.get(context, R.string.w_unit_mph);
        return WidgetStrings.get(context, R.string.w_unit_kmh);
    }

    public static String pressure(Context context, double hpa) {
        if (Double.isNaN(hpa)) return "—";
        String unit = WidgetPrefs.prefs(context).getString(WidgetPrefs.KEY_PRESSURE_UNIT, "hpa");
        if ("mmhg".equals(unit)) {
            return Math.round(hpa * 0.750061683) + " mmHg";
        }
        if ("inhg".equals(unit)) {
            return String.format(Locale.US, "%.2f inHg", hpa * 0.029529983);
        }
        return Math.round(hpa) + " hPa";
    }

    public static String visibility(Context context, double meters) {
        if (Double.isNaN(meters)) return "—";
        boolean inches = "in".equals(
                WidgetPrefs.prefs(context).getString(WidgetPrefs.KEY_PRECIP_UNIT, "mm"));
        double value = inches ? meters / 1609.344 : meters / 1000;
        String unit = inches ? "mi" : "km";
        return (value < 10 ? String.format(Locale.US, "%.1f", value) : String.valueOf(Math.round(value))) + " " + unit;
    }

    /** Длительность светового дня из пары локальных ISO. */
    public static String daylight(Context context, String sunrise, String sunset) {
        int minutes = minutesBetween(sunrise, sunset);
        if (minutes <= 0) return "—";
        return (minutes / 60) + " " + WidgetStrings.get(context, R.string.w_hours) + " " +
                (minutes % 60) + " " + WidgetStrings.get(context, R.string.w_minutes);
    }

    public static int minutesBetween(String fromIso, String toIso) {
        Date from = parseIso(fromIso);
        Date to = parseIso(toIso);
        if (from == null || to == null) return 0;
        return (int) ((to.getTime() - from.getTime()) / 60_000L);
    }

    public static Date parseDate(String dateKey) {
        if (dateKey == null || dateKey.length() < 10) return null;
        try {
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            format.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            return format.parse(dateKey.substring(0, 10));
        } catch (Exception ignored) {
            return null;
        }
    }

    public static Date parseIso(String iso) {
        if (iso == null || iso.length() < 16) return null;
        try {
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US);
            format.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            return format.parse(iso.substring(0, 16));
        } catch (Exception ignored) {
            return null;
        }
    }

    /**
     * Позиция солнца 0..1 между восходом и закатом. Время места сравнивается
     * как «настенное»: часы устройства плюс смещение места.
     */
    public static float sunProgress(String sunrise, String sunset, int utcOffsetSeconds) {
        Date from = parseIso(sunrise);
        Date to = parseIso(sunset);
        if (from == null || to == null || to.getTime() <= from.getTime()) return -1f;
        long localNow = System.currentTimeMillis() + utcOffsetSeconds * 1000L;
        return (localNow - from.getTime()) / (float) (to.getTime() - from.getTime());
    }

    /** Цвет температуры: холод — фиолетовый, тепло — оранжевый (как в приложении). */
    public static int tempColor(double celsius) {
        double[] stops = {-15, 0, 15, 30};
        int[] colors = {0xFF818CF8, 0xFF38BDF8, 0xFFFBBF24, 0xFFFB923C};
        if (celsius <= stops[0]) return colors[0];
        for (int i = 1; i < stops.length; i += 1) {
            if (celsius <= stops[i]) {
                float fraction = (float) ((celsius - stops[i - 1]) / (stops[i] - stops[i - 1]));
                return blend(colors[i - 1], colors[i], fraction);
            }
        }
        return colors[colors.length - 1];
    }

    private static int blend(int from, int to, float fraction) {
        return Color.rgb(
                Math.round(Color.red(from) + (Color.red(to) - Color.red(from)) * fraction),
                Math.round(Color.green(from) + (Color.green(to) - Color.green(from)) * fraction),
                Math.round(Color.blue(from) + (Color.blue(to) - Color.blue(from)) * fraction));
    }

    /** Восемь румбов направления ветра, локализованно. */
    public static String direction(Context context, double degrees) {
        if (Double.isNaN(degrees)) return "";
        int index = (int) Math.round(((degrees % 360) + 360) % 360 / 45.0) % 8;
        int[] res = {
                R.string.w_dir_n, R.string.w_dir_ne, R.string.w_dir_e, R.string.w_dir_se,
                R.string.w_dir_s, R.string.w_dir_sw, R.string.w_dir_w, R.string.w_dir_nw};
        return WidgetStrings.get(context, res[index]);
    }

    /** «с северо-запада»: румб в родительном падеже. */
    public static String directionFrom(Context context, double degrees) {
        if (Double.isNaN(degrees)) return "";
        int index = (int) Math.round(((degrees % 360) + 360) % 360 / 45.0) % 8;
        int[] res = {
                R.string.w_from_n, R.string.w_from_ne, R.string.w_from_e, R.string.w_from_se,
                R.string.w_from_s, R.string.w_from_sw, R.string.w_from_w, R.string.w_from_nw};
        return WidgetStrings.get(context, R.string.w_from, WidgetStrings.get(context, res[index]));
    }

    /** «7 ч 52» из числа минут, локализованно. */
    public static String duration(Context context, int minutes) {
        if (minutes <= 0) return "";
        return WidgetStrings.get(context, R.string.w_until_hm, minutes / 60, minutes % 60);
    }

    public static int uvLevelRes(double uv) {
        if (uv < 3) return R.string.w_uv_low;
        if (uv < 6) return R.string.w_uv_moderate;
        if (uv < 8) return R.string.w_uv_high;
        if (uv < 11) return R.string.w_uv_very_high;
        return R.string.w_uv_extreme;
    }

    public static int pressureHintRes(double hpa) {
        if (hpa >= 1020) return R.string.w_press_high;
        if (hpa <= 1006) return R.string.w_press_low;
        return R.string.w_press_normal;
    }

    // ---------------------------------------------------------------- луна

    private static final double SYNODIC_MONTH = 29.53058867;
    /** Новолуние 6 января 2000, 18:14 UTC. */
    private static final long NEW_MOON_REFERENCE = 947182440000L;

    /** Фаза 0..1: 0 новолуние, 0.25 первая четверть, 0.5 полнолуние. */
    public static double moonPhase(long millis) {
        double days = (millis - NEW_MOON_REFERENCE) / 86_400_000d;
        double phase = (days % SYNODIC_MONTH) / SYNODIC_MONTH;
        if (phase < 0) phase += 1;
        return phase;
    }

    public static int moonPhaseNameRes(double phase) {
        double p = ((phase % 1) + 1) % 1;
        if (p < 0.0625 || p >= 0.9375) return R.string.w_phase_new;
        if (p < 0.1875) return R.string.w_phase_waxing_crescent;
        if (p < 0.3125) return R.string.w_phase_first_quarter;
        if (p < 0.4375) return R.string.w_phase_waxing_gibbous;
        if (p < 0.5625) return R.string.w_phase_full;
        if (p < 0.6875) return R.string.w_phase_waning_gibbous;
        if (p < 0.8125) return R.string.w_phase_last_quarter;
        return R.string.w_phase_waning_crescent;
    }

    /** Освещённая доля диска в процентах. */
    public static int moonIllumination(double phase) {
        return (int) Math.round((1 - Math.cos(2 * Math.PI * phase)) / 2 * 100);
    }

    /** Дней до ближайшего полнолуния (если фаза < 0.5) или новолуния. */
    public static int moonDaysToNext(double phase) {
        double left = phase < 0.5 ? 0.5 - phase : 1 - phase;
        return Math.max(1, (int) Math.ceil(left * SYNODIC_MONTH));
    }
}
