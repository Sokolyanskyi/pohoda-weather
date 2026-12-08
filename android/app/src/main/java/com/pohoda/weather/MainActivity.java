package com.pohoda.weather;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        // The Android font scale (Accessibility settings) must reach the web UI.
        webView.getSettings().setTextZoom(
            Math.round(getResources().getConfiguration().fontScale * 100));
        webView.addJavascriptInterface(new ThemeBridge(), "AndroidTheme");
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
}