package com.pohoda.weather.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;

import java.util.Calendar;

/**
 * Аналоговый циферблат: обод, часовые и минутные штрихи, стрелки по текущему
 * времени и точка в центре. Рисуется в квадратный битмап заданного размера.
 */
public final class WidgetClock {
    private WidgetClock() {}

    public static Bitmap dial(Context context, int sizePx, WidgetPalette palette) {
        int size = Math.max(48, Math.min(sizePx, 512));
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float cx = size / 2f;
        float cy = size / 2f;
        float radius = size * 0.46f;

        Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
        ring.setStyle(Paint.Style.STROKE);
        ring.setStrokeWidth(Math.max(1f, size * 0.008f));
        ring.setColor(palette.text(0x28));
        canvas.drawCircle(cx, cy, radius, ring);

        for (int i = 0; i < 60; i += 1) {
            boolean hour = i % 5 == 0;
            double angle = Math.toRadians(i * 6 - 90);
            float outer = radius * 0.99f;
            float inner = radius * (hour ? 0.82f : 0.90f);
            Paint tick = new Paint(Paint.ANTI_ALIAS_FLAG);
            tick.setStrokeCap(Paint.Cap.ROUND);
            tick.setStrokeWidth(Math.max(1f, size * (hour ? 0.016f : 0.008f)));
            tick.setColor(palette.text(hour ? 0x66 : 0x2A));
            canvas.drawLine(
                    cx + (float) Math.cos(angle) * inner,
                    cy + (float) Math.sin(angle) * inner,
                    cx + (float) Math.cos(angle) * outer,
                    cy + (float) Math.sin(angle) * outer,
                    tick);
        }

        Calendar now = Calendar.getInstance();
        int minute = now.get(Calendar.MINUTE);
        int hour = now.get(Calendar.HOUR);

        float minuteAngle = (float) Math.toRadians(minute * 6 - 90);
        float hourAngle = (float) Math.toRadians((hour + minute / 60f) * 30 - 90);

        Paint minuteHand = new Paint(Paint.ANTI_ALIAS_FLAG);
        minuteHand.setStrokeCap(Paint.Cap.ROUND);
        minuteHand.setStrokeWidth(Math.max(2f, size * 0.026f));
        minuteHand.setColor(palette.text);
        canvas.drawLine(cx, cy,
                cx + (float) Math.cos(minuteAngle) * radius * 0.78f,
                cy + (float) Math.sin(minuteAngle) * radius * 0.78f,
                minuteHand);

        Paint hourHand = new Paint(Paint.ANTI_ALIAS_FLAG);
        hourHand.setStrokeCap(Paint.Cap.ROUND);
        hourHand.setStrokeWidth(Math.max(2.5f, size * 0.038f));
        hourHand.setColor(palette.text);
        canvas.drawLine(cx, cy,
                cx + (float) Math.cos(hourAngle) * radius * 0.52f,
                cy + (float) Math.sin(hourAngle) * radius * 0.52f,
                hourHand);

        Paint hub = new Paint(Paint.ANTI_ALIAS_FLAG);
        hub.setColor(palette.accent);
        canvas.drawCircle(cx, cy, Math.max(2f, size * 0.032f), hub);
        return bitmap;
    }
}
