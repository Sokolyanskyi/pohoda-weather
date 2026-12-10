package com.pohoda.weather.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/**
 * Единственный провайдер: все 15 дизайнов живут в нём, конкретный вид
 * выбирается в конфигурации и хранится на экземпляр виджета.
 */
public class PohodaWidgetProvider extends AppWidgetProvider {

    /** Минутный тик для аналоговых часов: перерисовка без обращения к сети. */
    private static final String ACTION_TICK = "com.pohoda.weather.widget.TICK";
    private static final long TICK_INTERVAL = 60_000L;

    private static PendingIntent tickIntent(Context context) {
        Intent intent = new Intent(context, PohodaWidgetProvider.class);
        intent.setAction(ACTION_TICK);
        return PendingIntent.getBroadcast(context, 1, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void scheduleTick(Context context) {
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarm == null) return;
        long now = System.currentTimeMillis();
        long next = now + TICK_INTERVAL - (now % TICK_INTERVAL);
        try {
            alarm.setRepeating(AlarmManager.RTC, next, TICK_INTERVAL, tickIntent(context));
        } catch (RuntimeException ignored) {
            // некоторые прошивки запрещают точные повторы — виджет просто обновится реже
        }
    }

    private static void cancelTick(Context context) {
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarm == null) return;
        alarm.cancel(tickIntent(context));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) WidgetUpdate.render(context, appWidgetManager, id);
        final PendingResult pending = goAsync();
        WidgetUpdate.refreshAsync(context, () -> {
            try {
                if (pending != null) pending.finish();
            } catch (RuntimeException ignored) {
                // процесс уже мог завершить broadcast
            }
        });
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        WidgetUpdate.render(context, appWidgetManager, appWidgetId);
    }

    @Override
    public void onEnabled(Context context) {
        WidgetUpdate.refreshAsync(context, null);
        scheduleTick(context);
    }

    @Override
    public void onDisabled(Context context) {
        cancelTick(context);
    }

    @Override
    public void onDeleted(Context context, int[] appWidgetIds) {
        for (int id : appWidgetIds) WidgetPrefs.removeStyle(context, id);
        if (appWidgetIds == null || appWidgetIds.length == 0) cancelTick(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_TICK.equals(action)) {
            WidgetUpdate.renderAll(context);
            return;
        }
        if (Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)
                || Intent.ACTION_LOCALE_CHANGED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            WidgetUpdate.renderAll(context);
            if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
                WidgetUpdate.refreshAsync(context, null);
            }
        }
    }
}
