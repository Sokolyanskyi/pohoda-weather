package com.pohoda.weather.widget;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioGroup;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import com.pohoda.weather.R;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Конфигурация при добавлении виджета: дизайн из 15, место, оформление,
 * единицы. Экран говорит на языке приложения.
 */
public class WidgetConfigActivity extends AppCompatActivity {
    private int widgetId = AppWidgetManager.INVALID_APPWIDGET_ID;
    private int selectedKind = 1;
    private WidgetPlace selectedPlace;

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());

    private LinearLayout stylesContainer;
    private LinearLayout resultsContainer;
    private TextView placeCurrent;
    private EditText query;
    private Button search;
    private RadioGroup themeGroup;
    private RadioGroup unitsGroup;

    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(WidgetStrings.localized(newBase));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setResult(RESULT_CANCELED);

        Bundle extras = getIntent() == null ? null : getIntent().getExtras();
        if (extras != null) {
            widgetId = extras.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        }
        if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish();
            return;
        }

        setContentView(R.layout.activity_widget_config);
        stylesContainer = findViewById(R.id.w_cfg_styles);
        resultsContainer = findViewById(R.id.w_cfg_results);
        placeCurrent = findViewById(R.id.w_cfg_place_current);
        query = findViewById(R.id.w_cfg_query);
        search = findViewById(R.id.w_cfg_search);
        themeGroup = findViewById(R.id.w_cfg_theme);
        unitsGroup = findViewById(R.id.w_cfg_units);

        selectedKind = WidgetPrefs.style(this, widgetId);
        if (!WidgetStyles.implemented(selectedKind)) selectedKind = 1;

        placeCurrent.setText(getString(R.string.w_cfg_place_current, WidgetPrefs.placeName(this)));
        query.setText(WidgetPrefs.placeName(this));

        String mode = WidgetPrefs.prefs(this).getString(WidgetPrefs.KEY_THEME_MODE, "");
        int themeId = "dark".equals(mode) ? R.id.w_cfg_theme_dark
                : "light".equals(mode) ? R.id.w_cfg_theme_light
                : R.id.w_cfg_theme_auto;
        themeGroup.check(themeId);
        unitsGroup.check("f".equals(WidgetPrefs.tempUnit(this)) ? R.id.w_cfg_unit_f : R.id.w_cfg_unit_c);

        buildStyles();
        search.setOnClickListener(v -> searchAsync());
        query.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                searchAsync();
                return true;
            }
            return false;
        });
        findViewById(R.id.w_cfg_save).setOnClickListener(v -> save());
        findViewById(R.id.w_cfg_cancel).setOnClickListener(v -> finish());
    }

    private void buildStyles() {
        stylesContainer.removeAllViews();
        LinearLayout row = null;
        for (int kind = 1; kind <= WidgetStyles.COUNT; kind += 1) {
            if ((kind - 1) % 2 == 0) {
                row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                stylesContainer.addView(row);
            }
            final int chosen = kind;
            boolean implemented = WidgetStyles.implemented(kind);
            TextView chip = new TextView(this);
            String name = getString(WidgetStyles.nameRes(kind));
            chip.setText(implemented ? name : name + " · " + getString(R.string.w_cfg_soon));
            chip.setTextSize(13);
            chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(10), dp(11), dp(10), dp(11));
            LinearLayout.LayoutParams params =
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            params.setMargins(dp(3), dp(3), dp(3), dp(3));
            chip.setLayoutParams(params);
            chip.setEnabled(implemented);
            chip.setOnClickListener(v -> {
                selectedKind = chosen;
                buildStyles();
            });
            applyChip(chip, kind == selectedKind, implemented);
            if (row != null) row.addView(chip);
        }
        if (WidgetStyles.COUNT % 2 == 1 && row != null) {
            View filler = new View(this);
            filler.setLayoutParams(new LinearLayout.LayoutParams(0, 1, 1f));
            row.addView(filler);
        }
    }

    private void applyChip(TextView chip, boolean selected, boolean implemented) {
        chip.setBackgroundResource(selected ? R.drawable.widget_cfg_chip_on : R.drawable.widget_cfg_chip_off);
        if (!implemented) chip.setTextColor(0xFF4A5875);
        else chip.setTextColor(selected ? 0xFFE8EEFC : 0xFF94A3C4);
    }

    private void searchAsync() {
        final String q = query.getText().toString().trim();
        if (q.isEmpty()) return;
        search.setEnabled(false);
        search.setText(R.string.w_cfg_searching);
        resultsContainer.removeAllViews();
        io.execute(() -> {
            final List<WidgetPlace> found;
            try {
                found = WeatherFetcher.search(getApplicationContext(), q);
            } catch (Exception error) {
                main.post(() -> showResults(null));
                return;
            }
            main.post(() -> showResults(found));
        });
    }

    private void showResults(List<WidgetPlace> found) {
        search.setEnabled(true);
        search.setText(R.string.w_cfg_search);
        resultsContainer.removeAllViews();
        if (found == null || found.isEmpty()) {
            TextView empty = new TextView(this);
            empty.setText(R.string.w_cfg_no_results);
            empty.setTextSize(13);
            empty.setTextColor(0xFF94A3C4);
            empty.setPadding(dp(4), dp(8), dp(4), dp(8));
            resultsContainer.addView(empty);
            return;
        }
        for (final WidgetPlace place : found) {
            TextView row = new TextView(this);
            row.setText(place.toString());
            row.setTextSize(14);
            row.setTextColor(0xFFC7D4EE);
            row.setPadding(dp(10), dp(10), dp(10), dp(10));
            row.setBackgroundResource(R.drawable.widget_cfg_chip_off);
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            params.setMargins(0, dp(4), 0, 0);
            row.setLayoutParams(params);
            row.setOnClickListener(v -> {
                selectedPlace = place;
                placeCurrent.setText(getString(R.string.w_cfg_place_current, place.name));
                for (int i = 0; i < resultsContainer.getChildCount(); i += 1) {
                    TextView child = (TextView) resultsContainer.getChildAt(i);
                    child.setBackgroundResource(R.drawable.widget_cfg_chip_off);
                    child.setTextColor(0xFFC7D4EE);
                }
                row.setBackgroundResource(R.drawable.widget_cfg_chip_on);
                row.setTextColor(0xFFE8EEFC);
            });
            resultsContainer.addView(row);
        }
    }

    private void save() {
        WidgetPrefs.setStyle(this, widgetId, selectedKind);
        if (selectedPlace != null) {
            WidgetPrefs.setPlace(this, selectedPlace.name, selectedPlace.admin,
                    selectedPlace.country, selectedPlace.lat, selectedPlace.lon);
        }
        SharedPreferences.Editor editor = WidgetPrefs.prefs(this).edit();
        int theme = themeGroup.getCheckedRadioButtonId();
        editor.putString(WidgetPrefs.KEY_THEME_MODE,
                theme == R.id.w_cfg_theme_dark ? "dark"
                        : theme == R.id.w_cfg_theme_light ? "light" : "auto");
        editor.putString(WidgetPrefs.KEY_TEMP_UNIT,
                unitsGroup.getCheckedRadioButtonId() == R.id.w_cfg_unit_f ? "f" : "c");
        editor.apply();

        AppWidgetManager manager = AppWidgetManager.getInstance(this);
        WidgetUpdate.render(this, manager, widgetId);
        WidgetUpdate.refreshAsync(this, null);

        Intent result = new Intent();
        result.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        setResult(RESULT_OK, result);
        finish();
    }

    @Override
    protected void onDestroy() {
        io.shutdownNow();
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(WidgetBackground.dp(this, value));
    }
}
