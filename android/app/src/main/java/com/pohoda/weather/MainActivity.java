package com.pohoda.weather;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.pohoda.weather.widget.WidgetBridge;
import com.pohoda.weather.widget.WidgetUpdate;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        // The Android font scale (Accessibility settings) must reach the web UI.
        webView.getSettings().setTextZoom(
            Math.round(getResources().getConfiguration().fontScale * 100));
        webView.addJavascriptInterface(new ThemeBridge(), "AndroidTheme");
        webView.addJavascriptInterface(new WidgetBridgeJs(), "AndroidWidget");
    }

    /** Lets the web layer tint the navigation bar with the active theme. */
    public class ThemeBridge {
        @JavascriptInterface
        public void setNavigationBar(String hex, boolean lightIcons) {
            runOnUiThread(() -> {
                try {
                    getWindow().setNavigationBarColor(Color.parseColor(hex));
                } catch (IllegalArgumentException ignored) {
                    return;
                }
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(
                    getWindow(), getWindow().getDecorView());
                controller.setAppearanceLightNavigationBars(lightIcons);
            });
        }
    }

    /**
     * Hands the widget layer the same place, units, language and theme colours
     * the app is using, so home-screen widgets never drift from settings.
     */
    public class WidgetBridgeJs {
        @JavascriptInterface
        public void setPrefs(String json) {
            WidgetBridge.applyPrefs(MainActivity.this, json);
            WidgetUpdate.renderAll(MainActivity.this);
        }

        @JavascriptInterface
        public void refresh() {
            WidgetUpdate.renderAll(MainActivity.this);
            WidgetUpdate.refreshAsync(MainActivity.this, null);
        }
    }
}