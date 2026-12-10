package com.pohoda.weather.widget;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.os.Bundle;

/** Размер виджета на экране в пикселях (для фоновых bitmap). */
public final class WidgetSize {
    private WidgetSize() {}

    private static Bundle options(Context context, AppWidgetManager manager, int widgetId) {
        try {
            Bundle bundle = manager.getAppWidgetOptions(widgetId);
            if (bundle != null) return bundle;
        } catch (RuntimeException ignored) {
            // виджет мог быть удалён между чтением списка и рендером
        }
        return new Bundle();
    }

    public static int widthPx(Context context, AppWidgetManager manager, int widgetId, int fallbackDp) {
        int dp = options(context, manager, widgetId)
                .getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, fallbackDp);
        return Math.round(WidgetBackground.dp(context, Math.max(80, Math.min(dp, 480))));
    }

    public static int heightPx(Context context, AppWidgetManager manager, int widgetId, int fallbackDp) {
        int dp = options(context, manager, widgetId)
                .getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, fallbackDp);
        return Math.round(WidgetBackground.dp(context, Math.max(40, Math.min(dp, 480))));
    }
}
