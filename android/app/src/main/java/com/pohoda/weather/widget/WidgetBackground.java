package com.pohoda.weather.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.util.TypedValue;

/**
 * Фон виджета рисуется в bitmap: RemoteViews не умеет менять цвет shape-drawable,
 * а так карточка получает точную палитру темы, градиент и свечение акцента.
 */
public final class WidgetBackground {
    private WidgetBackground() {}

    public static Bitmap card(Context context, int widthPx, int heightPx, WidgetPalette palette, float radiusDp) {
        int width = Math.max(1, Math.min(widthPx, 1600));
        int height = Math.max(1, Math.min(heightPx, 1600));
        float radius = dp(context, radiusDp);

        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        RectF bounds = new RectF(0, 0, width, height);
        Path clip = new Path();
        clip.addRoundRect(bounds, radius, radius, Path.Direction.CW);
        canvas.save();
        canvas.clipPath(clip);

        Paint base = new Paint(Paint.ANTI_ALIAS_FLAG);
        base.setShader(new LinearGradient(0, 0, width, height, palette.card, palette.bg, Shader.TileMode.CLAMP));
        canvas.drawRect(bounds, base);

        Paint glow = new Paint(Paint.ANTI_ALIAS_FLAG);
        glow.setShader(new RadialGradient(
                width, 0, Math.max(width, height) * 0.95f,
                palette.accent(52), palette.accent(0), Shader.TileMode.CLAMP));
        canvas.drawRect(bounds, glow);

        Paint depth = new Paint(Paint.ANTI_ALIAS_FLAG);
        depth.setShader(new RadialGradient(
                0, height, Math.max(width, height) * 0.85f,
                palette.accent(20), palette.accent(0), Shader.TileMode.CLAMP));
        canvas.drawRect(bounds, depth);
        canvas.restore();

        Paint border = new Paint(Paint.ANTI_ALIAS_FLAG);
        border.setStyle(Paint.Style.STROKE);
        border.setStrokeWidth(dp(context, 1));
        border.setColor(palette.line);
        float inset = dp(context, 0.5f);
        canvas.drawRoundRect(
                new RectF(inset, inset, width - inset, height - inset), radius, radius, border);
        return bitmap;
    }

    /** Полупрозрачная заливка с закруглением для чипов и плашек. */
    public static Bitmap rounded(Context context, int widthPx, int heightPx, float radiusDp, int color) {
        int width = Math.max(1, Math.min(widthPx, 1024));
        int height = Math.max(1, Math.min(heightPx, 1024));
        float radius = dp(context, radiusDp);
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(color);
        canvas.drawRoundRect(new RectF(0, 0, width, height), radius, radius, paint);
        return bitmap;
    }

    public static float dp(Context context, float value) {
        return TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, context.getResources().getDisplayMetrics());
    }
}
