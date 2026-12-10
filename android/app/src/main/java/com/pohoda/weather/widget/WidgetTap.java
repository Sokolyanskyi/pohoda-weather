package com.pohoda.weather.widget;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.AlarmClock;
import android.provider.CalendarContract;

/**
 * Зоны нажатия на виджете: часы -> будильник, дата -> календарь,
 * всё остальное -> приложение. У каждого виджета свой requestCode, иначе
 * PendingIntent'ы разных экземпляров перетирают друг друга.
 */
public final class WidgetTap {
    private WidgetTap() {}

    private static int flags() {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return flags;
    }

    public static PendingIntent app(Context context, int widgetId) {
        Intent intent = new Intent(context, com.pohoda.weather.MainActivity.class);
        intent.setAction("com.pohoda.weather.widget.OPEN");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, widgetId * 10 + 1, intent, flags());
    }

    public static PendingIntent alarm(Context context, int widgetId) {
        Intent intent = new Intent(AlarmClock.ACTION_SHOW_ALARMS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (intent.resolveActivity(context.getPackageManager()) == null) {
            intent = new Intent(AlarmClock.ACTION_SET_ALARM);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        if (intent.resolveActivity(context.getPackageManager()) == null) {
            return app(context, widgetId);
        }
        return PendingIntent.getActivity(context, widgetId * 10 + 2, intent, flags());
    }

    public static PendingIntent calendar(Context context, int widgetId) {
        Intent intent = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (intent.resolveActivity(context.getPackageManager()) == null) {
            intent = new Intent(Intent.ACTION_VIEW, CalendarContract.CONTENT_URI);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        }
        if (intent.resolveActivity(context.getPackageManager()) == null) {
            return app(context, widgetId);
        }
        return PendingIntent.getActivity(context, widgetId * 10 + 3, intent, flags());
    }
}
