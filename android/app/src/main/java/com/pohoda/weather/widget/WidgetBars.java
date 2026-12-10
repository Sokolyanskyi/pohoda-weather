package com.pohoda.weather.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;

/** Bitmap-графика для виджетов: полосы диапазонов температур и градиентные шкалы. */
public final class WidgetBars {
    private WidgetBars() {}

    /**
     * Вертикальная полоса дня: бледный трек на всю высоту и цветной диапазон
     * min..max на общей шкале недели. Рисуется с запасом по высоте, ImageView
     * масштабирует по fitXY.
     */
    public static Bitmap range(Context context, double min, double max,
                               double weekMin, double weekMax, int color) {
        int width = Math.max(2, Math.round(WidgetBackground.dp(context, 6)));
        int height = Math.max(8, Math.round(WidgetBackground.dp(context, 64)));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        float radius = width / 2f;

        Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        track.setColor(0x2E94A3C4);
        canvas.drawRoundRect(new RectF(0, 0, width, height), radius, radius, track);

        double span = Math.max(0.001, weekMax - weekMin);
        float top = (float) ((1 - (max - weekMin) / span) * height);
        float bottom = (float) ((1 - (min - weekMin) / span) * height);
        if (bottom - top < width) {
            float middle = (top + bottom) / 2f;
            top = middle - width / 2f;
            bottom = middle + width / 2f;
        }
        Paint band = new Paint(Paint.ANTI_ALIAS_FLAG);
        band.setColor(color);
        canvas.drawRoundRect(new RectF(0, Math.max(0, top), width, Math.min(height, bottom)),
                radius, radius, band);
        return bitmap;
    }

    /** Горизонтальный градиент для легенды шкалы. */
    public static Bitmap gradient(Context context, int widthPx, int heightPx, int[] colors) {
        int width = Math.max(2, Math.min(widthPx, 1024));
        int height = Math.max(1, Math.min(heightPx, 64));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setShader(new LinearGradient(0, 0, width, 0, colors, null, Shader.TileMode.CLAMP));
        float radius = height / 2f;
        canvas.drawRoundRect(new RectF(0, 0, width, height), radius, radius, paint);
        return bitmap;
    }

    /**
     * Столбик вероятности: заливка снизу вверх на долю fraction (0..1),
     * скруглённая сверху. Рисуется в полный размер колонки, ImageView fitXY.
     */
    public static Bitmap progress(Context context, int widthPx, int heightPx,
                                  float fraction, int trackColor, int topColor, int bottomColor) {
        int width = Math.max(2, Math.min(widthPx, 256));
        int height = Math.max(2, Math.min(heightPx, 512));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        float radius = Math.min(width / 2f, WidgetBackground.dp(context, 3));

        if (Color.alpha(trackColor) > 0) {
            Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
            track.setColor(trackColor);
            canvas.drawRoundRect(new RectF(0, 0, width, height), radius, radius, track);
        }

        float clamped = Math.max(0f, Math.min(1f, fraction));
        float filled = height * clamped;
        if (filled < 1f) return bitmap;

        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setShader(new LinearGradient(0, height - filled, 0, height,
                topColor, bottomColor, Shader.TileMode.CLAMP));
        RectF rect = new RectF(0, height - filled, width, height);
        canvas.drawRoundRect(rect, radius, radius, paint);
        return bitmap;
    }

    /**
     * Кривая температуры: линия по точкам с заливкой под ней и точками на
     * минимуме и максимуме. Значения нормализуются в высоту битмапа.
     */
    public static Bitmap spark(Context context, int widthPx, int heightPx,
                               float[] values, int lineColor, int fillColor, int dotColor) {
        int width = Math.max(8, Math.min(widthPx, 1024));
        int height = Math.max(8, Math.min(heightPx, 512));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        if (values == null || values.length < 2) return bitmap;

        float min = Float.MAX_VALUE;
        float max = -Float.MAX_VALUE;
        for (float value : values) {
            if (Float.isNaN(value)) continue;
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
        if (min == Float.MAX_VALUE) return bitmap;
        float span = Math.max(0.6f, max - min);

        float pad = WidgetBackground.dp(context, 8);
        float usable = height - pad * 2;
        int count = values.length;
        float step = width / (float) (count - 1);
        Path line = new Path();
        int minIndex = 0;
        int maxIndex = 0;
        for (int i = 0; i < count; i += 1) {
            float normalized = (values[i] - min) / span;
            float y = pad + (1 - normalized) * usable;
            float x = i * step;
            if (i == 0) line.moveTo(x, y);
            else line.lineTo(x, y);
            if (values[i] <= values[minIndex]) minIndex = i;
            if (values[i] >= values[maxIndex]) maxIndex = i;
        }

        Path area = new Path(line);
        area.lineTo(width, height);
        area.lineTo(0, height);
        area.close();

        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        fill.setShader(new LinearGradient(0, 0, 0, height,
                fillColor, 0x00FFFFFF & fillColor, Shader.TileMode.CLAMP));
        canvas.drawPath(area, fill);

        Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeWidth(Math.max(1.5f, WidgetBackground.dp(context, 2)));
        stroke.setStrokeCap(Paint.Cap.ROUND);
        stroke.setStrokeJoin(Paint.Join.ROUND);
        stroke.setColor(lineColor);
        canvas.drawPath(line, stroke);

        Paint dot = new Paint(Paint.ANTI_ALIAS_FLAG);
        dot.setColor(dotColor);
        float radius = Math.max(2.5f, WidgetBackground.dp(context, 3));
        float[] dots = {minIndex, maxIndex};
        for (float index : dots) {
            float normalized = (values[(int) index] - min) / span;
            canvas.drawCircle(index * step, pad + (1 - normalized) * usable, radius, dot);
        }
        return bitmap;
    }

    /**
     * Колодка термометра: фоновая дорожка и полоса от topFraction до
     * topFraction + heightFraction, вертикальный градиент.
     */    public static Bitmap band(Context context, int widthPx, int heightPx,
                              float topFraction, float heightFraction,
                              int trackColor, int topColor, int bottomColor) {
        int width = Math.max(4, Math.min(widthPx, 128));
        int height = Math.max(8, Math.min(heightPx, 512));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float trackRadius = WidgetBackground.dp(context, 4);
        Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        track.setColor(trackColor);
        canvas.drawRoundRect(new RectF(0, 0, width, height), trackRadius, trackRadius, track);

        float top = Math.max(0f, Math.min(1f, topFraction)) * height;
        float band = Math.max(0f, Math.min(1f, heightFraction)) * height;
        float bottom = Math.min(height, top + band);
        if (bottom - top < 4f) bottom = Math.min(height, top + 4f);

        float half = Math.min(width * 0.16f, WidgetBackground.dp(context, 5));
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setShader(new LinearGradient(0, top, 0, bottom,
                topColor, bottomColor, Shader.TileMode.CLAMP));
        canvas.drawRoundRect(new RectF(width / 2f - half, top, width / 2f + half, bottom),
                half, half, paint);
        return bitmap;
    }

    /**
     * Шкала УФ: радужная полоса 0..11+ и маркер на текущем значении.
     * value обрезается в 0..11, позиция линейная.
     */
    public static Bitmap uvScale(Context context, int widthPx, int heightPx,
                                 double value, int markerFill, int markerRing) {
        int width = Math.max(16, Math.min(widthPx, 1024));
        int height = Math.max(6, Math.min(heightPx, 64));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float radius = height / 2f;
        Paint track = new Paint(Paint.ANTI_ALIAS_FLAG);
        track.setShader(new LinearGradient(0, 0, width, 0,
                new int[]{0xFF38BDF8, 0xFF22C55E, 0xFFFBBF24, 0xFFF97316, 0xFFEF4444, 0xFFA855F7},
                new float[]{0f, 0.22f, 0.45f, 0.66f, 0.84f, 1f},
                Shader.TileMode.CLAMP));
        canvas.drawRoundRect(new RectF(0, 0, width, height), radius, radius, track);

        float clamped = (float) Math.max(0, Math.min(11, value));
        float x = Math.max(radius, Math.min(width - radius, clamped / 11f * width));

        Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
        ring.setColor(markerRing);
        canvas.drawCircle(x, height / 2f, radius * 1.55f, ring);

        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        fill.setColor(markerFill);
        canvas.drawCircle(x, height / 2f, radius * 1.05f, fill);
        return bitmap;
    }

    /**
     * Компас ветра: кольцо, четыре штриха по сторонам света и стрелка,
     * повёрнутая на градусы (0 — север, по часовой). Стрелка смотрит туда,
     * откуда дует ветер.
     */
    public static Bitmap compass(Context context, int sizePx, double degrees,
                                 int ringColor, int tickColor, int arrowColor, int hubFill) {
        int size = Math.max(24, Math.min(sizePx, 512));
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);

        float cx = size / 2f;
        float cy = size / 2f;
        float radius = size * 0.46f;

        Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
        ring.setStyle(Paint.Style.STROKE);
        ring.setStrokeWidth(Math.max(1f, size * 0.02f));
        ring.setColor(ringColor);
        canvas.drawCircle(cx, cy, radius, ring);

        Paint tick = new Paint(Paint.ANTI_ALIAS_FLAG);
        tick.setStrokeCap(Paint.Cap.ROUND);
        tick.setStrokeWidth(Math.max(1f, size * 0.02f));
        tick.setColor(tickColor);
        for (int i = 0; i < 4; i += 1) {
            double angle = Math.toRadians(i * 90 - 90);
            float inner = radius * 0.86f;
            float outer = radius * 0.99f;
            canvas.drawLine(
                    cx + (float) Math.cos(angle) * inner,
                    cy + (float) Math.sin(angle) * inner,
                    cx + (float) Math.cos(angle) * outer,
                    cy + (float) Math.sin(angle) * outer,
                    tick);
        }

        canvas.save();
        float rotation = Double.isNaN(degrees) ? 0f : (float) (((degrees % 360) + 360) % 360);
        canvas.rotate(rotation, cx, cy);

        Paint shaft = new Paint(Paint.ANTI_ALIAS_FLAG);
        shaft.setStrokeCap(Paint.Cap.ROUND);
        shaft.setStrokeWidth(Math.max(1.5f, size * 0.055f));
        shaft.setColor(arrowColor);
        float tail = cy + radius * 0.56f;
        float neck = cy - radius * 0.40f;
        canvas.drawLine(cx, tail, cx, neck, shaft);

        float head = Math.max(2f, size * 0.075f);
        android.graphics.Path arrow = new android.graphics.Path();
        arrow.moveTo(cx, cy - radius * 0.80f);
        arrow.lineTo(cx - head * 1.25f, cy - radius * 0.38f);
        arrow.lineTo(cx + head * 1.25f, cy - radius * 0.38f);
        arrow.close();
        Paint headPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        headPaint.setColor(arrowColor);
        canvas.drawPath(arrow, headPaint);
        canvas.restore();

        Paint hub = new Paint(Paint.ANTI_ALIAS_FLAG);
        hub.setColor(hubFill);
        canvas.drawCircle(cx, cy, Math.max(2f, size * 0.045f), hub);
        Paint hubRing = new Paint(Paint.ANTI_ALIAS_FLAG);
        hubRing.setStyle(Paint.Style.STROKE);
        hubRing.setStrokeWidth(Math.max(1f, size * 0.022f));
        hubRing.setColor(arrowColor);
        canvas.drawCircle(cx, cy, Math.max(2f, size * 0.045f), hubRing);
        return bitmap;
    }
}
