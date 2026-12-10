package com.pohoda.weather.widget;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/** Обновление данных и перерисовка всех экземпляров виджетов. */
public final class WidgetUpdate {
    private static final String TAG = "PohodaWidget";
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean FETCHING = new AtomicBoolean(false);

    private WidgetUpdate() {}

    /**
     * Скачивает прогноз в фоне и перерисовывает виджеты. Параллельные вызовы
     * схлопываются: лаунчер может дёрнуть onUpdate для каждого экземпляра.
     */
    public static void refreshAsync(final Context context, final Runnable done) {
        final Context app = context.getApplicationContext();
        if (!FETCHING.compareAndSet(false, true)) {
            if (done != null) done.run();
            return;
        }
        IO.execute(() -> {
            try {
                JSONObject snapshot = WeatherFetcher.fetch(app);
                WidgetPrefs.saveSnapshot(app, snapshot.toString());
                WidgetPrefs.setLastFetch(app, System.currentTimeMillis());
            } catch (Exception error) {
                Log.w(TAG, "weather refresh failed", error);
            } finally {
                FETCHING.set(false);
            }
            renderAll(app);
            if (done != null) done.run();
        });
    }

    public static void renderAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, PohodaWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        for (int id : ids) render(context, manager, id);
    }

    public static void render(Context context, AppWidgetManager manager, int widgetId) {
        try {
            int kind = WidgetPrefs.style(context, widgetId);
            if (!WidgetStyles.implemented(kind)) kind = 1;
            manager.updateAppWidget(
                    widgetId,
                    WidgetRenderer.build(context, widgetId, kind, WidgetSnapshot.load(context)));
        } catch (Exception error) {
            Log.e(TAG, "render widget " + widgetId + " failed", error);
        }
    }
}
