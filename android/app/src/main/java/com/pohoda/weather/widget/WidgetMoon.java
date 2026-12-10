package com.pohoda.weather.widget;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

/**
 * Диск луны: тёмная основа, освещённая часть по терминатору (эллипс,
 * сужающийся к четвертям) и мягкое свечение. Фаза 0..1.
 */
public final class WidgetMoon {
    private WidgetMoon() {}

    public static Bitmap disc(Context context, int sizePx, double phase, WidgetPalette palette) {
        int size = Math.max(48, Math.min(sizePx, 512));
        Bitmap bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        float cx = size / 2f;
        float cy = size / 2f;
        float radius = size * 0.36f;

        Paint glow = new Paint(Paint.ANTI_ALIAS_FLAG);
        glow.setShader(new RadialGradient(cx, cy, size / 2f,
                palette.accent(46), palette.accent(0), Shader.TileMode.CLAMP));
        canvas.drawCircle(cx, cy, size / 2f, glow);

        Paint dark = new Paint(Paint.ANTI_ALIAS_FLAG);
        dark.setColor(palette.dark ? 0xFF141C2B : 0xFFDBE3EF);
        canvas.drawCircle(cx, cy, radius, dark);

        Paint rim = new Paint(Paint.ANTI_ALIAS_FLAG);
        rim.setStyle(Paint.Style.STROKE);
        rim.setStrokeWidth(Math.max(1f, size * 0.012f));
        rim.setColor(palette.line);
        canvas.drawCircle(cx, cy, radius, rim);

        // Зеркалим убывающую луну: освещённая сторона у неё слева.
        canvas.save();
        if (phase >= 0.5) canvas.scale(-1, 1, cx, cy);
        double q = phase >= 0.5 ? 1 - phase : phase;
        float k = (float) Math.max(0.012, Math.abs(Math.cos(2 * Math.PI * q)));

        Path lit = new Path();
        RectF outer = new RectF(cx - radius, cy - radius, cx + radius, cy + radius);
        lit.addArc(outer, -90, 180);
        RectF terminator = new RectF(cx - radius * k, cy - radius, cx + radius * k, cy + radius);
        lit.arcTo(terminator, 90, q <= 0.25 ? -180 : 180, false);
        lit.close();

        Paint light = new Paint(Paint.ANTI_ALIAS_FLAG);
        light.setColor(palette.dark ? 0xFFEEF2F8 : 0xFFFFFDF6);
        canvas.drawPath(lit, light);
        canvas.restore();

        return bitmap;
    }
}
