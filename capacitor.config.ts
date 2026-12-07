import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.pohoda.weather",
  appName: "Погода",
  webDir: "out",
  android: {
    // Смешанный контент выключен: приложение живёт только на HTTPS-запросах,
    // иначе WebView пришлось бы разрешать незащищённые источники.
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: "DARK",
      backgroundColor: "#070c18",
    },
  },
};

export default config;
