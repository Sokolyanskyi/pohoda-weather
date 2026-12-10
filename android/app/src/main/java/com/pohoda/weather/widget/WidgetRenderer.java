package com.pohoda.weather.widget;

import android.app.AlarmManager;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

import com.pohoda.weather.R;

import org.json.JSONObject;

/**
 * Сборка RemoteViews для каждого вида виджета. Пока реализован №1 «Сейчас»;
 * остальные добавляются по мере одобрения дизайнов.
 */
public final class WidgetRenderer {
    private static final int[] WEEK_DAY = {
            R.id.w_wd1, R.id.w_wd2, R.id.w_wd3, R.id.w_wd4, R.id.w_wd5, R.id.w_wd6, R.id.w_wd7};
    private static final int[] WEEK_ICON = {
            R.id.w_wicon1, R.id.w_wicon2, R.id.w_wicon3, R.id.w_wicon4,
            R.id.w_wicon5, R.id.w_wicon6, R.id.w_wicon7};
    private static final int[] WEEK_MAX = {
            R.id.w_wmax1, R.id.w_wmax2, R.id.w_wmax3, R.id.w_wmax4,
            R.id.w_wmax5, R.id.w_wmax6, R.id.w_wmax7};
    private static final int[] WEEK_BAR = {
            R.id.w_wbar1, R.id.w_wbar2, R.id.w_wbar3, R.id.w_wbar4,
            R.id.w_wbar5, R.id.w_wbar6, R.id.w_wbar7};
    private static final int[] WEEK_MIN = {
            R.id.w_wmin1, R.id.w_wmin2, R.id.w_wmin3, R.id.w_wmin4,
            R.id.w_wmin5, R.id.w_wmin6, R.id.w_wmin7};
    private static final int[] HOUR_COL = {
            R.id.w_hcol1, R.id.w_hcol2, R.id.w_hcol3, R.id.w_hcol4,
            R.id.w_hcol5, R.id.w_hcol6, R.id.w_hcol7, R.id.w_hcol8};
    private static final int[] HOUR_LABEL = {
            R.id.w_hh1, R.id.w_hh2, R.id.w_hh3, R.id.w_hh4,
            R.id.w_hh5, R.id.w_hh6, R.id.w_hh7, R.id.w_hh8};
    private static final int[] HOUR_ICON = {
            R.id.w_hicon1, R.id.w_hicon2, R.id.w_hicon3, R.id.w_hicon4,
            R.id.w_hicon5, R.id.w_hicon6, R.id.w_hicon7, R.id.w_hicon8};
    private static final int[] HOUR_TEMP = {
            R.id.w_htemp1, R.id.w_htemp2, R.id.w_htemp3, R.id.w_htemp4,
            R.id.w_htemp5, R.id.w_htemp6, R.id.w_htemp7, R.id.w_htemp8};
    private static final int[] HOUR_POP = {
            R.id.w_hpop1, R.id.w_hpop2, R.id.w_hpop3, R.id.w_hpop4,
            R.id.w_hpop5, R.id.w_hpop6, R.id.w_hpop7, R.id.w_hpop8};
    private static final int[] DETAIL_TILE = {
            R.id.w_dtile1, R.id.w_dtile2, R.id.w_dtile3, R.id.w_dtile4, R.id.w_dtile5, R.id.w_dtile6};
    private static final int[] DETAIL_LABEL = {
            R.id.w_dlabel1, R.id.w_dlabel2, R.id.w_dlabel3, R.id.w_dlabel4, R.id.w_dlabel5, R.id.w_dlabel6};
    private static final int[] DETAIL_VALUE = {
            R.id.w_dvalue1, R.id.w_dvalue2, R.id.w_dvalue3, R.id.w_dvalue4, R.id.w_dvalue5, R.id.w_dvalue6};
    private static final int[] DETAIL_SUB = {
            R.id.w_dsub1, R.id.w_dsub2, R.id.w_dsub3, R.id.w_dsub4, R.id.w_dsub5, R.id.w_dsub6};
    private static final int[] PRECIP_POP = {
            R.id.w_ppop1, R.id.w_ppop2, R.id.w_ppop3, R.id.w_ppop4,
            R.id.w_ppop5, R.id.w_ppop6, R.id.w_ppop7, R.id.w_ppop8};
    private static final int[] PRECIP_BAR = {
            R.id.w_pbar1, R.id.w_pbar2, R.id.w_pbar3, R.id.w_pbar4,
            R.id.w_pbar5, R.id.w_pbar6, R.id.w_pbar7, R.id.w_pbar8};
    private static final int[] PRECIP_HOUR = {
            R.id.w_phour1, R.id.w_phour2, R.id.w_phour3, R.id.w_phour4,
            R.id.w_phour5, R.id.w_phour6, R.id.w_phour7, R.id.w_phour8};
    private static final int[] THERMO_DAY = {
            R.id.w_tday1, R.id.w_tday2, R.id.w_tday3, R.id.w_tday4,
            R.id.w_tday5, R.id.w_tday6, R.id.w_tday7};
    private static final int[] THERMO_MAX = {
            R.id.w_tmax1, R.id.w_tmax2, R.id.w_tmax3, R.id.w_tmax4,
            R.id.w_tmax5, R.id.w_tmax6, R.id.w_tmax7};
    private static final int[] THERMO_MIN = {
            R.id.w_tmin1, R.id.w_tmin2, R.id.w_tmin3, R.id.w_tmin4,
            R.id.w_tmin5, R.id.w_tmin6, R.id.w_tmin7};
    private static final int[] THERMO_BAR = {
            R.id.w_tbar1, R.id.w_tbar2, R.id.w_tbar3, R.id.w_tbar4,
            R.id.w_tbar5, R.id.w_tbar6, R.id.w_tbar7};

    private WidgetRenderer() {}

    public static RemoteViews build(Context context, int widgetId, int kind, WidgetSnapshot snapshot) {
        switch (kind) {
            case 15:
                return night(context, widgetId, snapshot);
            case 14:
                return wind(context, widgetId, snapshot);
            case 13:
                return uv(context, widgetId, snapshot);
            case 12:
                return clockAnalog(context, widgetId, snapshot);
            case 11:
                return weekThermo(context, widgetId, snapshot);
            case 10:
                return day(context, widgetId, snapshot);
            case 9:
                return strip(context, widgetId, snapshot);
            case 8:
                return precip(context, widgetId, snapshot);
            case 7:
                return moon(context, widgetId, snapshot);
            case 5:
                return details(context, widgetId, snapshot);
            case 4:
                return hourly(context, widgetId, snapshot);
            case 3:
                return week(context, widgetId, snapshot);
            case 2:
                return clock(context, widgetId, snapshot);
            case 1:
            default:
                return now(context, widgetId, snapshot);
        }
    }

    // ---------------------------------------------------------------- №1

    private static RemoteViews now(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_01_now);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(1));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(1));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_place_sub, palette.muted);
        views.setTextColor(R.id.w_temp, palette.text);
        views.setTextColor(R.id.w_cond, palette.text);
        views.setTextColor(R.id.w_feels, palette.muted);
        views.setTextColor(R.id.w_range, palette.muted);
        views.setTextColor(R.id.w_clock, palette.text);
        views.setTextColor(R.id.w_date, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.text(28));
        views.setInt(R.id.w_pop, "setBackgroundResource",
                palette.dark ? R.drawable.widget_pill_dark : R.drawable.widget_pill_light);
        views.setTextColor(R.id.w_pop, palette.accent);

        if (snapshot != null) {
            String kind = snapshot.kind();
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            views.setTextViewText(R.id.w_place_sub, snapshot.placeCountry());
            views.setImageViewResource(R.id.w_icon, WeatherCode.iconRes(kind, snapshot.isDay()));
            views.setTextViewText(R.id.w_temp, WidgetFormat.temp(context, snapshot.nowDouble("temp")));
            views.setTextViewText(R.id.w_cond, WidgetStrings.get(context, WeatherCode.kindRes(kind)));

            double feels = snapshot.nowDouble("feels");
            views.setTextViewText(R.id.w_feels, Double.isNaN(feels)
                    ? ""
                    : WidgetStrings.get(context, R.string.w_feels, WidgetFormat.temp(context, feels)));

            JSONObject today = snapshot.today();
            int pop = today == null ? -1 : today.optInt("pop", -1);
            if (pop >= 0) {
                views.setTextViewText(R.id.w_pop, "↓ " + pop + "%");
                views.setViewVisibility(R.id.w_pop, View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.w_pop, View.GONE);
            }
            if (today != null) {
                views.setTextViewText(R.id.w_range,
                        WidgetFormat.temp(context, today.optDouble("max"))
                                + " / " + WidgetFormat.temp(context, today.optDouble("min")));
            }

            String local = snapshot.nowTime();
            String dateKey = local.length() >= 10 ? local.substring(0, 10) : "";
            views.setTextViewText(R.id.w_date,
                    WidgetFormat.weekdayShort(context, dateKey) + ", " + WidgetFormat.dayMonth(context, dateKey));
        } else {
            views.setTextViewText(R.id.w_temp, "—");
            views.setTextViewText(R.id.w_cond, WidgetStrings.get(context, R.string.w_no_data));
            views.setTextViewText(R.id.w_feels, "");
            views.setViewVisibility(R.id.w_pop, View.GONE);
            views.setTextViewText(R.id.w_range, "");
            String dateKey = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                    .format(new java.util.Date());
            views.setTextViewText(R.id.w_date,
                    WidgetFormat.weekdayShort(context, dateKey) + ", " + WidgetFormat.dayMonth(context, dateKey));
        }

        views.setOnClickPendingIntent(R.id.w_clock, WidgetTap.alarm(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_date, WidgetTap.calendar(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №2

    private static RemoteViews clock(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_02_clock);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(2));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(2));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_hour, palette.text);
        views.setTextColor(R.id.w_minute, palette.text);
        views.setTextColor(R.id.w_colon, palette.accent);
        views.setTextColor(R.id.w_ampm, palette.accent);
        views.setTextColor(R.id.w_date, palette.muted);
        views.setTextColor(R.id.w_weather, palette.muted);
        views.setTextColor(R.id.w_updated, palette.muted);
        views.setTextColor(R.id.w_alarm_time, palette.accent);
        views.setInt(R.id.w_alarm, "setBackgroundResource",
                palette.dark ? R.drawable.widget_pill_dark : R.drawable.widget_pill_light);
        views.setImageViewResource(R.id.w_alarm_icon,
                palette.dark ? R.drawable.ic_bell_dark : R.drawable.ic_bell_light);

        String alarm = nextAlarm(context);
        if (alarm != null) {
            views.setTextViewText(R.id.w_alarm_time, alarm);
            views.setViewVisibility(R.id.w_alarm, View.VISIBLE);
            views.setOnClickPendingIntent(R.id.w_alarm, WidgetTap.alarm(context, widgetId));
        } else {
            views.setViewVisibility(R.id.w_alarm, View.GONE);
        }

        if (snapshot != null) {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            views.setImageViewResource(R.id.w_icon, WeatherCode.iconRes(snapshot.kind(), snapshot.isDay()));
            views.setTextViewText(R.id.w_weather,
                    WidgetFormat.temp(context, snapshot.nowDouble("temp")) + " · "
                            + WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));
            String local = snapshot.nowTime();
            String date = WidgetFormat.fullDate(context, local);
            if (date.isEmpty() && local.length() >= 10) {
                date = WidgetFormat.weekdayShort(context, local.substring(0, 10)) + ", "
                        + WidgetFormat.dayMonth(context, local.substring(0, 10));
            }
            views.setTextViewText(R.id.w_date, date);
            views.setTextViewText(R.id.w_updated, WidgetFormat.hhmm(local));
        } else {
            String dateKey = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                    .format(new java.util.Date());
            views.setTextViewText(R.id.w_date,
                    WidgetFormat.weekdayShort(context, dateKey) + ", " + WidgetFormat.dayMonth(context, dateKey));
            views.setTextViewText(R.id.w_weather, WidgetStrings.get(context, R.string.w_no_data));
            views.setTextViewText(R.id.w_updated, "");
        }

        views.setOnClickPendingIntent(R.id.w_time_row, WidgetTap.alarm(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_date, WidgetTap.calendar(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_weather_row, WidgetTap.app(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №3

    private static RemoteViews week(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_03_week);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(3));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(3));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextColor(R.id.w_legend_range, palette.muted);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_name_3));

        int available = snapshot == null ? 0 : Math.min(7, snapshot.dayCount());
        if (available == 0) {
            for (int i = 0; i < 7; i += 1) columnVisible(views, i, i == 0);
            views.setTextViewText(WEEK_DAY[0], "--");
            views.setImageViewResource(WEEK_ICON[0], R.drawable.wx_cloudy);
            views.setTextViewText(WEEK_MAX[0], "—");
            views.setTextViewText(WEEK_MIN[0], "—");
            views.setViewVisibility(WEEK_BAR[0], View.INVISIBLE);
            views.setTextViewText(R.id.w_legend_range, "");
            views.setViewVisibility(R.id.w_legend_scale, View.INVISIBLE);
        } else {
            double weekMin = Double.MAX_VALUE;
            double weekMax = -Double.MAX_VALUE;
            for (int i = 0; i < available; i += 1) {
                JSONObject day = snapshot.day(i);
                weekMin = Math.min(weekMin, day.optDouble("min", 0));
                weekMax = Math.max(weekMax, day.optDouble("max", 0));
            }
            if (weekMax - weekMin < 2) {
                weekMin -= 1;
                weekMax += 1;
            }
            for (int i = 0; i < 7; i += 1) {
                if (i >= available) {
                    columnVisible(views, i, false);
                    continue;
                }
                JSONObject day = snapshot.day(i);
                columnVisible(views, i, true);
                views.setTextViewText(WEEK_DAY[i],
                        WidgetFormat.weekdayShort(context, day.optString("d", "")));
                views.setImageViewResource(WEEK_ICON[i],
                        WeatherCode.iconRes(WeatherCode.kind(day.optInt("code", 0)), true));
                views.setTextViewText(WEEK_MAX[i], WidgetFormat.temp(context, day.optDouble("max")));
                views.setTextViewText(WEEK_MIN[i], WidgetFormat.temp(context, day.optDouble("min")));
                double average = (day.optDouble("min") + day.optDouble("max")) / 2;
                views.setImageViewBitmap(WEEK_BAR[i], WidgetBars.range(
                        context,
                        day.optDouble("min"),
                        day.optDouble("max"),
                        weekMin,
                        weekMax,
                        WidgetFormat.tempColor(average)));
            }
            views.setTextViewText(R.id.w_legend_range,
                    WidgetFormat.temp(context, weekMin) + " … " + WidgetFormat.temp(context, weekMax));
            views.setImageViewBitmap(R.id.w_legend_scale, WidgetBars.gradient(
                    context,
                    Math.round(WidgetBackground.dp(context, 140)),
                    Math.round(WidgetBackground.dp(context, 3)),
                    new int[]{0xFF818CF8, 0xFF38BDF8, 0xFFFBBF24, 0xFFFB923C}));
            views.setViewVisibility(R.id.w_legend_scale, View.VISIBLE);
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    private static void columnVisible(RemoteViews views, int index, boolean visible) {
        int visibility = visible ? View.VISIBLE : View.GONE;
        views.setViewVisibility(WEEK_DAY[index], visibility);
        views.setViewVisibility(WEEK_ICON[index], visibility);
        views.setViewVisibility(WEEK_MAX[index], visibility);
        views.setViewVisibility(WEEK_BAR[index], visibility);
        views.setViewVisibility(WEEK_MIN[index], visibility);
    }

    // ---------------------------------------------------------------- №4

    private static RemoteViews hourly(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_04_hourly);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(4));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(4));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_name_4));

        int available = snapshot == null ? 0 : Math.min(8, snapshot.hourCount());
        if (available == 0) {
            views.setInt(HOUR_COL[0], "setBackgroundColor", android.graphics.Color.TRANSPARENT);
            for (int i = 0; i < 8; i += 1) hourVisible(views, i, false);
        } else {
            views.setInt(HOUR_COL[0], "setBackgroundResource",
                    palette.dark ? R.drawable.widget_now_dark : R.drawable.widget_now_light);
            for (int i = 0; i < 8; i += 1) {
                if (i >= available) {
                    hourVisible(views, i, false);
                    continue;
                }
                hourVisible(views, i, true);
                JSONObject hour = snapshot.hour(i);
                String time = hour.optString("t", "");
                views.setTextViewText(HOUR_LABEL[i], WidgetFormat.hourLabel(time));
                views.setTextColor(HOUR_LABEL[i], i == 0 ? palette.text : palette.muted);
                views.setImageViewResource(HOUR_ICON[i],
                        WeatherCode.iconRes(
                                WeatherCode.kind(hour.optInt("code", 0)),
                                hour.optBoolean("day", true)));
                views.setTextViewText(HOUR_TEMP[i], WidgetFormat.temp(context, hour.optDouble("temp")));
                views.setTextColor(HOUR_TEMP[i], palette.text);
                int pop = hour.optInt("pop", -1);
                views.setTextViewText(HOUR_POP[i], pop < 0 ? "" : pop + "%");
                views.setTextColor(HOUR_POP[i], pop >= 50 ? 0xFF38BDF8 : palette.muted);
            }
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    private static void hourVisible(RemoteViews views, int index, boolean visible) {
        int visibility = visible ? View.VISIBLE : View.GONE;
        views.setViewVisibility(HOUR_LABEL[index], visibility);
        views.setViewVisibility(HOUR_ICON[index], visibility);
        views.setViewVisibility(HOUR_TEMP[index], visibility);
        views.setViewVisibility(HOUR_POP[index], visibility);
    }

    // ---------------------------------------------------------------- №5

    private static RemoteViews details(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_05_details);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(5));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(5));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_name_5));
        int tile = palette.dark ? R.drawable.widget_tile_dark : R.drawable.widget_tile_light;
        for (int i = 0; i < 6; i += 1) {
            views.setInt(DETAIL_TILE[i], "setBackgroundResource", tile);
            views.setTextColor(DETAIL_LABEL[i], palette.muted);
            views.setTextColor(DETAIL_VALUE[i], palette.text);
            views.setTextColor(DETAIL_SUB[i], palette.muted);
        }

        views.setTextViewText(DETAIL_LABEL[0], WidgetStrings.get(context, R.string.w_wind));
        views.setTextViewText(DETAIL_LABEL[1], WidgetStrings.get(context, R.string.w_humidity));
        views.setTextViewText(DETAIL_LABEL[2], WidgetStrings.get(context, R.string.w_pressure));
        views.setTextViewText(DETAIL_LABEL[3], WidgetStrings.get(context, R.string.w_uv));
        views.setTextViewText(DETAIL_LABEL[4], WidgetStrings.get(context, R.string.w_visibility));
        views.setTextViewText(DETAIL_LABEL[5], WidgetStrings.get(context, R.string.w_clouds));

        if (snapshot == null) {
            for (int i = 0; i < 6; i += 1) {
                views.setTextViewText(DETAIL_VALUE[i], "—");
                views.setTextViewText(DETAIL_SUB[i], "");
            }
        } else {
            double wind = snapshot.nowDouble("wind");
            double gust = snapshot.nowDouble("gust");
            double direction = snapshot.nowDouble("dir");
            views.setTextViewText(DETAIL_VALUE[0], WidgetFormat.wind(context, wind));
            String gustText = Double.isNaN(gust)
                    ? ""
                    : " · " + WidgetStrings.get(context, R.string.w_gust) + " " + Math.round(gust);
            views.setTextViewText(DETAIL_SUB[0], WidgetFormat.direction(context, direction) + gustText);

            double humidity = snapshot.nowDouble("hum");
            views.setTextViewText(DETAIL_VALUE[1],
                    Double.isNaN(humidity) ? "—" : Math.round(humidity) + "%");
            double dew = snapshot.nowDouble("dew");
            views.setTextViewText(DETAIL_SUB[1], Double.isNaN(dew)
                    ? ""
                    : WidgetStrings.get(context, R.string.w_dew) + " " + WidgetFormat.temp(context, dew));

            double pressure = snapshot.nowDouble("press");
            views.setTextViewText(DETAIL_VALUE[2], WidgetFormat.pressure(context, pressure));
            views.setTextViewText(DETAIL_SUB[2], Double.isNaN(pressure)
                    ? ""
                    : WidgetStrings.get(context, WidgetFormat.pressureHintRes(pressure)));

            double uv = snapshot.nowDouble("uv");
            views.setTextViewText(DETAIL_VALUE[3],
                    Double.isNaN(uv) ? "—" : String.valueOf(Math.round(uv)));
            views.setTextViewText(DETAIL_SUB[3], Double.isNaN(uv)
                    ? ""
                    : WidgetStrings.get(context, WidgetFormat.uvLevelRes(uv)));

            double visibility = snapshot.nowDouble("vis");
            views.setTextViewText(DETAIL_VALUE[4], WidgetFormat.visibility(context, visibility));
            views.setTextViewText(DETAIL_SUB[4],
                    WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));

            double clouds = snapshot.nowDouble("cloud");
            views.setTextViewText(DETAIL_VALUE[5],
                    Double.isNaN(clouds) ? "—" : Math.round(clouds) + "%");
            views.setTextViewText(DETAIL_SUB[5], "");
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    /** Ближайший будильник системы в формате ЧЧ:ММ, или null. */
    private static String nextAlarm(Context context) {
        try {
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (manager == null) return null;
            AlarmManager.AlarmClockInfo info = manager.getNextAlarmClock();
            if (info == null) return null;
            java.text.SimpleDateFormat format =
                    new java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault());
            return format.format(new java.util.Date(info.getTriggerTime()));
        } catch (RuntimeException ignored) {
            return null;
        }
    }

    // ---------------------------------------------------------------- №7

    private static RemoteViews moon(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_07_moon);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(7));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(7));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextColor(R.id.w_phase, palette.text);
        views.setTextColor(R.id.w_illum, palette.muted);
        views.setTextColor(R.id.w_next, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_moon));

        double phase = WidgetFormat.moonPhase(System.currentTimeMillis());
        int illumination = WidgetFormat.moonIllumination(phase);
        views.setImageViewBitmap(R.id.w_moon, WidgetMoon.disc(context, 176, phase, palette));
        views.setTextViewText(R.id.w_phase, WidgetStrings.get(context, WidgetFormat.moonPhaseNameRes(phase)));
        views.setTextViewText(R.id.w_illum,
                WidgetStrings.get(context, R.string.w_illuminated, illumination));

        int days = WidgetFormat.moonDaysToNext(phase);
        int nextRes = phase < 0.5 ? R.string.w_next_full : R.string.w_next_new;
        views.setTextViewText(R.id.w_next, WidgetStrings.get(context, nextRes, days));

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №8

    private static RemoteViews precip(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_08_precip);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(8));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(8));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_rate, palette.text);
        views.setTextColor(R.id.w_unit, palette.muted);
        views.setTextColor(R.id.w_kind, palette.muted);
        views.setTextColor(R.id.w_peak, palette.muted);
        views.setTextColor(R.id.w_sumlabel, palette.muted);
        views.setTextColor(R.id.w_sum, palette.text);
        views.setTextColor(R.id.w_footpeak, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);
        views.setInt(R.id.w_chip, "setBackgroundResource",
                palette.dark ? R.drawable.widget_pill_dark : R.drawable.widget_pill_light);
        views.setTextColor(R.id.w_chip, palette.dark ? 0xFFC3CDF8 : 0xFF1D4ED8);
        views.setTextViewText(R.id.w_unit, WidgetFormat.precipRateUnit(context));
        views.setTextViewText(R.id.w_sumlabel, WidgetStrings.get(context, R.string.w_per_day));

        boolean snow = false;
        double rate = Double.NaN;
        int code = 0;
        if (snapshot != null) {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            rate = snapshot.nowDouble("precip");
            code = snapshot.nowInt("code");
            int kindRes = WidgetFormat.precipKindRes(code);
            snow = kindRes == R.string.w_kind_snow || kindRes == R.string.w_kind_sleet;
            views.setTextViewText(R.id.w_chip, WidgetStrings.get(context, kindRes));
        } else {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            views.setTextViewText(R.id.w_chip, WidgetStrings.get(context, R.string.w_precipitation));
        }

        int trackColor = palette.dark ? 0x0DFFFFFF : 0x0E55637A;
        int topColor = snow ? 0xFFE0E7FF : 0xFF7DD3FC;
        int bottomColor = snow ? 0xFFA5B4FC : 0xFF38BDF8;
        int peakTop = snow ? 0xFFC7D2FE : 0xFFA5B4FC;
        int peakBottom = snow ? 0xFF818CF8 : 0xFF6366F1;

        int peakIndex = -1;
        int peakValue = -1;
        String peakHour = "";
        int[] pops = new int[8];
        String[] hours = new String[8];
        for (int i = 0; i < 8; i += 1) {
            JSONObject hour = snapshot == null ? null : snapshot.hour(i);
            pops[i] = hour == null ? -1 : hour.optInt("pop", -1);
            hours[i] = hour == null ? "" : WidgetFormat.hourLabel(hour.optString("t"));
            if (pops[i] > peakValue) {
                peakValue = pops[i];
                peakIndex = i;
                peakHour = hours[i];
            }
        }

        for (int i = 0; i < 8; i += 1) {
            boolean peak = i == peakIndex && peakValue > 0;
            views.setTextViewText(PRECIP_HOUR[i], hours[i]);
            views.setTextColor(PRECIP_HOUR[i], palette.muted);
            views.setTextColor(PRECIP_POP[i], peak ? palette.text : palette.muted);
            views.setTextViewText(PRECIP_POP[i], pops[i] < 0 ? "" : String.valueOf(pops[i]));
            float fraction = pops[i] <= 0 ? 0f : pops[i] / 100f;
            views.setImageViewBitmap(PRECIP_BAR[i], WidgetBars.progress(context, 40, 120, fraction,
                    trackColor,
                    peak ? peakTop : topColor,
                    peak ? peakBottom : bottomColor));
        }

        if (snapshot == null || Double.isNaN(rate)) {
            views.setTextViewText(R.id.w_rate, "—");
            views.setTextViewText(R.id.w_kind, WidgetStrings.get(context, R.string.w_dry));
            views.setTextViewText(R.id.w_peak, "");
            views.setTextViewText(R.id.w_sum, "—");
            views.setTextViewText(R.id.w_footpeak, "");
        } else {
            java.util.Locale locale = new java.util.Locale(WidgetPrefs.locale(context));
            views.setTextViewText(R.id.w_rate, WidgetFormat.precipNumber(context, rate));
            String kindLine = WidgetStrings.get(context, WidgetFormat.intensityRes(rate)) + " " +
                    WidgetStrings.get(context, WidgetFormat.precipKindRes(code)).toLowerCase(locale);
            views.setTextViewText(R.id.w_kind, rate <= 0
                    ? WidgetStrings.get(context, R.string.w_dry)
                    : kindLine);
            String peakText = peakValue <= 0
                    ? ""
                    : WidgetStrings.get(context, R.string.w_peak, peakValue, peakHour + ":00");
            views.setTextViewText(R.id.w_peak, peakText);
            views.setTextViewText(R.id.w_footpeak, peakText);
            JSONObject today = snapshot.today();
            double sum = today == null ? Double.NaN : today.optDouble("precip", Double.NaN);
            views.setTextViewText(R.id.w_sum, WidgetFormat.precip(context, sum));
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №9

    private static RemoteViews strip(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_09_strip);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(9));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(9));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 18));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_temp, palette.text);
        views.setTextColor(R.id.w_cond, palette.muted);
        views.setTextColor(R.id.w_range, palette.muted);
        views.setTextColor(R.id.w_wind, palette.muted);
        views.setTextColor(R.id.w_next, palette.dark ? 0xFFC3CDF8 : 0xFF1D4ED8);

        float density = context.getResources().getDisplayMetrics().density;
        int widthDp = Math.round(width / Math.max(1f, density));
        int placeVisibility = widthDp >= 230 ? View.VISIBLE : View.GONE;
        int windVisibility = widthDp >= 270 ? View.VISIBLE : View.GONE;
        views.setViewVisibility(R.id.w_place, placeVisibility);
        views.setViewVisibility(R.id.w_wind, windVisibility);

        if (snapshot == null) {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            views.setTextViewText(R.id.w_temp, "—");
            views.setTextViewText(R.id.w_cond, WidgetStrings.get(context, R.string.w_no_data));
            views.setTextViewText(R.id.w_range, "");
            views.setTextViewText(R.id.w_wind, "");
            views.setTextViewText(R.id.w_next, "");
        } else {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            views.setTextViewText(R.id.w_temp, WidgetFormat.temp(context, snapshot.nowDouble("temp")));
            views.setTextViewText(R.id.w_cond,
                    WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));
            views.setImageViewResource(R.id.w_icon, WeatherCode.iconRes(snapshot.kind(), snapshot.isDay()));

            JSONObject today = snapshot.today();
            String range = "";
            if (today != null) {
                range = WidgetFormat.temp(context, today.optDouble("max", Double.NaN)) + " / " +
                        WidgetFormat.temp(context, today.optDouble("min", Double.NaN));
            }
            views.setTextViewText(R.id.w_range, range);
            views.setTextViewText(R.id.w_wind, WidgetFormat.wind(context, snapshot.nowDouble("wind")));

            JSONObject hour = snapshot.hour(1);
            views.setTextViewText(R.id.w_next, hour == null
                    ? ""
                    : "› " + WidgetFormat.temp(context, hour.optDouble("temp", Double.NaN)));
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №10

    private static RemoteViews day(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_10_day);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(10));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(10));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 24));

        int[] labels = {R.id.w_slabel1, R.id.w_slabel2, R.id.w_slabel3, R.id.w_slabel4};
        int[] values = {R.id.w_svalue1, R.id.w_svalue2, R.id.w_svalue3, R.id.w_svalue4};
        int[] tiles = {R.id.w_stile1, R.id.w_stile2, R.id.w_stile3, R.id.w_stile4};
        int tileRes = palette.dark ? R.drawable.widget_tile_dark : R.drawable.widget_tile_light;
        for (int i = 0; i < 4; i += 1) {
            views.setInt(tiles[i], "setBackgroundResource", tileRes);
            views.setTextColor(labels[i], palette.muted);
            views.setTextColor(values[i], palette.text);
        }
        views.setTextViewText(labels[0], WidgetStrings.get(context, R.string.w_wind));
        views.setTextViewText(labels[1], WidgetStrings.get(context, R.string.w_humidity));
        views.setTextViewText(labels[2], WidgetStrings.get(context, R.string.w_pressure));
        views.setTextViewText(labels[3], WidgetStrings.get(context, R.string.w_uv));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_date, palette.muted);
        views.setTextColor(R.id.w_temp, palette.text);
        views.setTextColor(R.id.w_cond, palette.muted);
        views.setTextColor(R.id.w_feels, palette.muted);
        views.setTextColor(R.id.w_srise, palette.text);
        views.setTextColor(R.id.w_sset, palette.text);
        views.setTextColor(R.id.w_pop, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);

        if (snapshot == null) {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            views.setTextViewText(R.id.w_date, "");
            views.setTextViewText(R.id.w_temp, "—");
            views.setTextViewText(R.id.w_cond, WidgetStrings.get(context, R.string.w_no_data));
            views.setTextViewText(R.id.w_feels, "");
            for (int i = 0; i < 4; i += 1) views.setTextViewText(values[i], "—");
            views.setTextViewText(R.id.w_srise, "");
            views.setTextViewText(R.id.w_sset, "");
            views.setTextViewText(R.id.w_pop, "");
        } else {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            JSONObject today = snapshot.today();
            views.setTextViewText(R.id.w_date, today == null
                    ? ""
                    : WidgetStrings.get(context, R.string.w_today) + " · " +
                    WidgetFormat.dayMonth(context, today.optString("d")));
            views.setTextViewText(R.id.w_temp, WidgetFormat.temp(context, snapshot.nowDouble("temp")));
            views.setTextViewText(R.id.w_cond,
                    WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));
            views.setImageViewResource(R.id.w_icon, WeatherCode.iconRes(snapshot.kind(), snapshot.isDay()));
            views.setTextViewText(R.id.w_feels,
                    WidgetStrings.get(context, R.string.w_feels,
                            WidgetFormat.temp(context, snapshot.nowDouble("feels"))));

            float[] temps = new float[Math.min(24, snapshot.hourCount())];
            for (int i = 0; i < temps.length; i += 1) {
                JSONObject hour = snapshot.hour(i);
                temps[i] = hour == null ? Float.NaN : (float) hour.optDouble("temp", Double.NaN);
            }
            int curveWidth = Math.max(120, width - Math.round(WidgetBackground.dp(context, 32)));
            int curveHeight = Math.max(40, Math.round(WidgetBackground.dp(context, 54)));
            int accent = palette.dark ? 0xFF818CF8 : 0xFF2563EB;
            views.setImageViewBitmap(R.id.w_curve, WidgetBars.spark(context, curveWidth, curveHeight,
                    temps, accent, palette.dark ? 0x59818CF8 : 0x382563EB, accent));

            views.setTextViewText(values[0], WidgetFormat.wind(context, snapshot.nowDouble("wind")));
            double humidity = snapshot.nowDouble("hum");
            views.setTextViewText(values[1],
                    Double.isNaN(humidity) ? "—" : Math.round(humidity) + "%");
            String pressure = WidgetFormat.pressure(context, snapshot.nowDouble("press"));
            int space = pressure.indexOf(' ');
            views.setTextViewText(values[2], space > 0 ? pressure.substring(0, space) : pressure);
            double uv = snapshot.nowDouble("uv");
            views.setTextViewText(values[3], Double.isNaN(uv) ? "—" : String.valueOf(Math.round(uv)));

            views.setTextViewText(R.id.w_srise, today == null ? "" : "↑ " + WidgetFormat.hhmm(today.optString("sunrise")));
            views.setTextViewText(R.id.w_sset, today == null ? "" : "↓ " + WidgetFormat.hhmm(today.optString("sunset")));
            int pop = today == null ? -1 : today.optInt("pop", -1);
            views.setTextViewText(R.id.w_pop, pop < 0 ? "" : WidgetFormat.rain(pop));
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №11

    private static RemoteViews weekThermo(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_11_week_thermo);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(11));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(11));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextColor(R.id.w_axis1, palette.muted);
        views.setTextColor(R.id.w_axis2, palette.muted);
        views.setTextColor(R.id.w_axis3, palette.muted);
        views.setTextColor(R.id.w_coldlabel, palette.muted);
        views.setTextColor(R.id.w_cold, palette.text);
        views.setTextColor(R.id.w_hint, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_week));
        views.setTextViewText(R.id.w_coldlabel, WidgetStrings.get(context, R.string.w_coldest));

        if (snapshot == null || snapshot.dayCount() == 0) {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            for (int i = 0; i < 7; i += 1) {
                views.setTextViewText(THERMO_DAY[i], "");
                views.setTextViewText(THERMO_MAX[i], "—");
                views.setTextViewText(THERMO_MIN[i], "");
                views.setViewVisibility(THERMO_BAR[i], View.GONE);
            }
            views.setTextViewText(R.id.w_axis1, "");
            views.setTextViewText(R.id.w_axis2, "");
            views.setTextViewText(R.id.w_axis3, "");
            views.setTextViewText(R.id.w_cold, "");
            views.setTextViewText(R.id.w_hint, "");
        } else {
            views.setTextViewText(R.id.w_place, snapshot.placeName());

            int count = Math.min(7, snapshot.dayCount());
            double[] maxes = new double[count];
            double[] mins = new double[count];
            double lo = Double.MAX_VALUE;
            double hi = -Double.MAX_VALUE;
            int coldest = 0;
            for (int i = 0; i < count; i += 1) {
                JSONObject day = snapshot.day(i);
                maxes[i] = day == null ? Double.NaN : day.optDouble("max", Double.NaN);
                mins[i] = day == null ? Double.NaN : day.optDouble("min", Double.NaN);
                if (!Double.isNaN(mins[i]) && mins[i] < lo) {
                    lo = mins[i];
                    coldest = i;
                }
                if (!Double.isNaN(maxes[i])) hi = Math.max(hi, maxes[i]);
            }
            if (lo == Double.MAX_VALUE) lo = 0;
            if (hi == -Double.MAX_VALUE) hi = 0;
            double rangeMax = Math.ceil(hi + 1);
            double rangeMin = Math.floor(lo - 1);
            double span = Math.max(1, rangeMax - rangeMin);

            views.setTextViewText(R.id.w_axis1, WidgetFormat.temp(context, rangeMax));
            views.setTextViewText(R.id.w_axis2, WidgetFormat.temp(context, (rangeMax + rangeMin) / 2));
            views.setTextViewText(R.id.w_axis3, WidgetFormat.temp(context, rangeMin));

            int trackColor = palette.dark ? 0x0DFFFFFF : 0x0E55637A;
            for (int i = 0; i < 7; i += 1) {
                views.setTextColor(THERMO_DAY[i], i == 0 ? palette.text : palette.muted);
                views.setTextColor(THERMO_MAX[i], palette.text);
                views.setTextColor(THERMO_MIN[i], palette.muted);
                if (i >= count) {
                    views.setTextViewText(THERMO_DAY[i], "");
                    views.setTextViewText(THERMO_MAX[i], "");
                    views.setTextViewText(THERMO_MIN[i], "");
                    views.setViewVisibility(THERMO_BAR[i], View.GONE);
                    continue;
                }
                JSONObject day = snapshot.day(i);
                String dateKey = day == null ? "" : day.optString("d");
                views.setTextViewText(THERMO_DAY[i], WidgetFormat.weekdayShort(context, dateKey));
                views.setTextViewText(THERMO_MAX[i], WidgetFormat.temp(context, maxes[i]));
                views.setTextViewText(THERMO_MIN[i], WidgetFormat.temp(context, mins[i]));

                double top = (rangeMax - maxes[i]) / span;
                double bandHeight = (maxes[i] - mins[i]) / span;
                views.setViewVisibility(THERMO_BAR[i], View.VISIBLE);
                views.setImageViewBitmap(THERMO_BAR[i], WidgetBars.band(context, 48, 200,
                        (float) top, (float) bandHeight, trackColor,
                        i == 0 ? 0xFFA5B4FC : 0xFFFBBF24,
                        i == 0 ? 0xFF6366F1 : 0xFF818CF8));
            }

            JSONObject coldDay = snapshot.day(coldest);
            views.setTextViewText(R.id.w_cold, WidgetFormat.weekdayShort(context,
                    coldDay == null ? "" : coldDay.optString("d")) + ", " +
                    WidgetFormat.temp(context, lo));

            int warmest = 0;
            for (int i = 1; i < count; i += 1) {
                if (maxes[i] > maxes[warmest]) warmest = i;
            }
            if (warmest > 0 && maxes[warmest] > maxes[0] + 0.5) {
                JSONObject warmDay = snapshot.day(warmest);
                views.setTextViewText(R.id.w_hint, WidgetStrings.get(context, R.string.w_warmer,
                        WidgetFormat.weekdayShort(context, warmDay == null ? "" : warmDay.optString("d"))));
            } else {
                views.setTextViewText(R.id.w_hint, WidgetStrings.get(context, R.string.w_even));
            }
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №12

    private static RemoteViews clockAnalog(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_12_clock);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(12));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(12));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextColor(R.id.w_temp, palette.text);
        views.setTextColor(R.id.w_cond, palette.muted);
        views.setTextColor(R.id.w_date, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_clock));

        int size = Math.max(96, Math.round(WidgetBackground.dp(context, 112)));
        views.setImageViewBitmap(R.id.w_clock, WidgetClock.dial(context, size, palette));

        if (snapshot == null) {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            views.setTextViewText(R.id.w_temp, "—");
            views.setTextViewText(R.id.w_cond, "");
            views.setTextViewText(R.id.w_date, "");
        } else {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            views.setTextViewText(R.id.w_temp, WidgetFormat.temp(context, snapshot.nowDouble("temp")));
            views.setTextViewText(R.id.w_cond,
                    WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));
            views.setTextViewText(R.id.w_date, WidgetFormat.fullDate(context, snapshot.nowTime()));
        }

        views.setOnClickPendingIntent(R.id.w_clock, WidgetTap.alarm(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_foot, WidgetTap.app(context, widgetId));
        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №13

    private static RemoteViews uv(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_13_uv);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(13));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(13));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 18));

        views.setTextColor(R.id.w_uvcap, palette.muted);
        views.setTextColor(R.id.w_uvval, palette.text);
        views.setTextColor(R.id.w_uvmax, palette.muted);
        views.setTextColor(R.id.w_uvhint, palette.muted);

        double value = snapshot == null ? Double.NaN : snapshot.nowDouble("uv");
        double daily = Double.NaN;
        if (snapshot != null) {
            JSONObject today = snapshot.today();
            daily = today == null ? Double.NaN : today.optDouble("uv", Double.NaN);
        }

        if (Double.isNaN(value)) {
            views.setTextViewText(R.id.w_uvval, "—");
            views.setTextViewText(R.id.w_uvlevel, "");
            views.setTextViewText(R.id.w_uvmax, "");
            views.setTextViewText(R.id.w_uvhint, "");
        } else {
            views.setTextViewText(R.id.w_uvval, String.valueOf(Math.round(value)));
            views.setTextViewText(R.id.w_uvlevel,
                    WidgetStrings.get(context, WidgetFormat.uvLevelRes(value)));
            views.setTextColor(R.id.w_uvlevel, uvColor(value));
            views.setTextViewText(R.id.w_uvhint,
                    WidgetStrings.get(context, uvHintRes(value)));
            views.setTextViewText(R.id.w_uvmax, Double.isNaN(daily)
                    ? ""
                    : WidgetStrings.get(context, R.string.w_peak_day, String.valueOf(Math.round(daily))));
        }

        int barWidth = Math.max(64, width - Math.round(WidgetBackground.dp(context, 24)));
        int barHeight = Math.max(8, Math.round(WidgetBackground.dp(context, 9)));
        views.setImageViewBitmap(R.id.w_uvbar, WidgetBars.uvScale(context, barWidth, barHeight,
                Double.isNaN(value) ? 0 : value, 0xFFFFFFFF, palette.dark ? 0x8C0F172A : 0xE6E2E8F0));

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    private static int uvHintRes(double uv) {
        if (uv < 3) return R.string.w_uv_hint_low;
        if (uv < 6) return R.string.w_uv_hint_moderate;
        if (uv < 8) return R.string.w_uv_hint_high;
        if (uv < 11) return R.string.w_uv_hint_very_high;
        return R.string.w_uv_hint_extreme;
    }

    private static int uvColor(double uv) {
        if (uv < 3) return 0xFF38BDF8;
        if (uv < 6) return 0xFFFBBF24;
        if (uv < 8) return 0xFFF97316;
        if (uv < 11) return 0xFFEF4444;
        return 0xFFA855F7;
    }

    // ---------------------------------------------------------------- №14

    private static RemoteViews wind(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_14_wind);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(14));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(14));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 18));

        views.setTextColor(R.id.w_wspeed, palette.text);
        views.setTextColor(R.id.w_wunit, palette.muted);
        views.setTextColor(R.id.w_wpoint, palette.text);
        views.setTextColor(R.id.w_wgust, palette.text);
        views.setTextColor(R.id.w_wgustlabel, palette.muted);
        views.setTextViewText(R.id.w_wgustlabel, WidgetStrings.get(context, R.string.w_gust));

        double speed = snapshot == null ? Double.NaN : snapshot.nowDouble("wind");
        double gust = snapshot == null ? Double.NaN : snapshot.nowDouble("gust");
        double degrees = snapshot == null ? Double.NaN : snapshot.nowDouble("dir");

        int size = Math.max(40, Math.round(WidgetBackground.dp(context, 48)));
        views.setImageViewBitmap(R.id.w_wdir, WidgetBars.compass(context, size, degrees,
                palette.text(0x33), palette.text(0x59), palette.accent,
                palette.dark ? 0xFF101A2C : 0xFFF6F9FE));

        if (Double.isNaN(speed)) {
            views.setTextViewText(R.id.w_wspeed, "—");
            views.setTextViewText(R.id.w_wunit, "");
            views.setTextViewText(R.id.w_wpoint, "");
            views.setTextViewText(R.id.w_wgust, "");
        } else {
            views.setTextViewText(R.id.w_wspeed, WidgetFormat.windValue(context, speed));
            views.setTextViewText(R.id.w_wunit, WidgetFormat.windUnitLabel(context));
            views.setTextViewText(R.id.w_wpoint, WidgetFormat.direction(context, degrees));
            views.setTextViewText(R.id.w_wgust,
                    Double.isNaN(gust) ? "" : WidgetFormat.windValue(context, gust));
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }

    // ---------------------------------------------------------------- №15

    private static RemoteViews night(Context context, int widgetId, WidgetSnapshot snapshot) {
        WidgetPalette palette = WidgetPalette.load(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_15_night);

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int width = WidgetSize.widthPx(context, manager, widgetId, WidgetStyles.minWidthDp(15));
        int height = WidgetSize.heightPx(context, manager, widgetId, WidgetStyles.minHeightDp(15));
        views.setImageViewBitmap(R.id.w_bg, WidgetBackground.card(context, width, height, palette, 22));

        views.setTextColor(R.id.w_place, palette.text);
        views.setTextColor(R.id.w_title, palette.muted);
        views.setTextColor(R.id.w_temp, palette.text);
        views.setTextColor(R.id.w_cond, palette.muted);
        views.setTextColor(R.id.w_phase, palette.muted);
        views.setTextColor(R.id.w_suntime, palette.text);
        views.setTextColor(R.id.w_sunlabel, palette.muted);
        views.setTextColor(R.id.w_until, palette.text);
        views.setTextColor(R.id.w_untillabel, palette.muted);
        views.setTextColor(R.id.w_feels, palette.muted);
        views.setTextColor(R.id.w_windline, palette.muted);
        views.setInt(R.id.w_divider, "setBackgroundColor", palette.line);
        views.setTextViewText(R.id.w_title, WidgetStrings.get(context, R.string.w_night));

        long now = System.currentTimeMillis();
        double phase = WidgetFormat.moonPhase(now);
        int moonSize = Math.max(48, Math.round(WidgetBackground.dp(context, 64)));
        views.setImageViewBitmap(R.id.w_moon, WidgetMoon.disc(context, moonSize, phase, palette));
        views.setTextViewText(R.id.w_phase, WidgetStrings.get(context, R.string.w_phase_line,
                WidgetStrings.get(context, WidgetFormat.moonPhaseNameRes(phase)),
                WidgetFormat.moonIllumination(phase)));

        if (snapshot == null) {
            views.setTextViewText(R.id.w_place, WidgetPrefs.placeName(context));
            views.setTextViewText(R.id.w_temp, "—");
            views.setTextViewText(R.id.w_cond, "");
            views.setTextViewText(R.id.w_suntime, "");
            views.setTextViewText(R.id.w_sunlabel, "");
            views.setTextViewText(R.id.w_until, "");
            views.setTextViewText(R.id.w_untillabel, "");
            views.setTextViewText(R.id.w_feels, "");
            views.setTextViewText(R.id.w_windline, "");
        } else {
            views.setTextViewText(R.id.w_place, snapshot.placeName());
            views.setTextViewText(R.id.w_temp, WidgetFormat.temp(context, snapshot.nowDouble("temp")));
            views.setTextViewText(R.id.w_cond, WidgetStrings.get(context, WeatherCode.kindRes(snapshot.kind())));

            JSONObject today = snapshot.today();
            boolean day = snapshot.isDay();
            String target = null;
            if (today != null) {
                target = today.optString(day ? "sunset" : "sunrise");
            }
            views.setTextViewText(R.id.w_suntime, WidgetFormat.hhmm(target));
            views.setTextViewText(R.id.w_sunlabel,
                    WidgetStrings.get(context, day ? R.string.w_sunset : R.string.w_dawn));
            views.setTextViewText(R.id.w_untillabel,
                    WidgetStrings.get(context, day ? R.string.w_until_evening : R.string.w_until_morning));
            views.setTextViewText(R.id.w_until,
                    WidgetFormat.duration(context, WidgetFormat.minutesBetween(snapshot.nowTime(), target)));

            double feels = snapshot.nowDouble("feels");
            views.setTextViewText(R.id.w_feels, Double.isNaN(feels)
                    ? ""
                    : WidgetStrings.get(context, R.string.w_feels, WidgetFormat.temp(context, feels)));
            views.setTextViewText(R.id.w_windline, WidgetStrings.get(context, R.string.w_wind_line,
                    WidgetFormat.wind(context, snapshot.nowDouble("wind"))));
        }

        views.setOnClickPendingIntent(R.id.w_root, WidgetTap.app(context, widgetId));
        return views;
    }
}