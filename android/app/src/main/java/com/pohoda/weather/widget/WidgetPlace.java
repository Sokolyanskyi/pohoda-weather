package com.pohoda.weather.widget;

/** Место для виджета: то, что выбрано в конфигурации или прислано приложением. */
public final class WidgetPlace {
    public final String name;
    public final String admin;
    public final String country;
    public final double lat;
    public final double lon;

    public WidgetPlace(String name, String admin, String country, double lat, double lon) {
        this.name = name == null ? "" : name;
        this.admin = admin == null ? "" : admin;
        this.country = country == null ? "" : country;
        this.lat = lat;
        this.lon = lon;
    }

    public String subtitle() {
        StringBuilder sb = new StringBuilder();
        if (!admin.isEmpty()) sb.append(admin);
        if (!country.isEmpty()) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(country);
        }
        return sb.toString();
    }

    @Override
    public String toString() {
        String sub = subtitle();
        return sub.isEmpty() ? name : name + " · " + sub;
    }
}
