package com.pohoda.weather.widget;

import android.content.Context;
import android.content.res.Configuration;

import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Строки виджета на языке приложения. У приложения свой переключатель языка,
 * поэтому ресурсы читаются через контекст с принудительной локалью, а не через
 * локаль системы.
 */
public final class WidgetStrings {
    private static final Set<String> SUPPORTED =
            new HashSet<>(Arrays.asList("en", "ru", "uk", "pl", "de", "es"));
    private static final Map<String, Context> CACHE = new HashMap<>();

    private WidgetStrings() {}

    public static boolean supports(String lang) {
        return lang != null && SUPPORTED.contains(lang);
    }

    public static Context localized(Context context) {
        String lang = WidgetPrefs.locale(context);
        synchronized (CACHE) {
            Context cached = CACHE.get(lang);
            if (cached != null) return cached;
            Configuration config = new Configuration(context.getResources().getConfiguration());
            config.setLocale(new Locale(lang));
            Context localized = context.getApplicationContext().createConfigurationContext(config);
            CACHE.put(lang, localized);
            return localized;
        }
    }

    public static String get(Context context, int resId) {
        return localized(context).getString(resId);
    }

    public static String get(Context context, int resId, Object... args) {
        return localized(context).getString(resId, args);
    }
}
