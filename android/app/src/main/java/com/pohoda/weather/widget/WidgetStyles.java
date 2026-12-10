package com.pohoda.weather.widget;

import com.pohoda.weather.R;

/** Каталог 15 видов виджетов: имя, минимальный размер, готовность. */
public final class WidgetStyles {
    public static final int COUNT = 15;

    /** kind, minWidthDp, minHeightDp (ячейка ≈ 70dp - 30). */
    private static final int[][] META = {
            {1, 110, 110},
            {2, 110, 110},
            {3, 250, 110},
            {4, 250, 110},
            {5, 250, 110},
            {6, 110, 110},
            {7, 110, 110},
            {8, 250, 110},
            {9, 250, 40},
            {10, 250, 250},
            {11, 250, 110},
            {12, 110, 110},
            {13, 110, 60},
            {14, 110, 40},
            {15, 250, 110},
    };

    private static final int[] NAMES = {
            R.string.w_name_1, R.string.w_name_2, R.string.w_name_3, R.string.w_name_4,
            R.string.w_name_5, R.string.w_name_6, R.string.w_name_7, R.string.w_name_8,
            R.string.w_name_9, R.string.w_name_10, R.string.w_name_11, R.string.w_name_12,
            R.string.w_name_13, R.string.w_name_14, R.string.w_name_15,
    };

    private WidgetStyles() {}

    public static int nameRes(int kind) {
        if (kind < 1 || kind > COUNT) return NAMES[0];
        return NAMES[kind - 1];
    }

    public static int minWidthDp(int kind) {
        return meta(kind)[1];
    }

    public static int minHeightDp(int kind) {
        return meta(kind)[2];
    }

    private static int[] meta(int kind) {
        for (int[] row : META) {
            if (row[0] == kind) return row;
        }
        return META[0];
    }

    /** Пока реализован только №1; остальные появятся по мере одобрения. */
    public static boolean implemented(int kind) {
        return (kind >= 1 && kind <= 5) || (kind >= 7 && kind <= 15);
    }
}
