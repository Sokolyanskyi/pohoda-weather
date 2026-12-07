import type { NextConfig } from "next";

/**
 * APK-сборка (`BUILD_TARGET=apk`): тот же интерфейс, но без сервера — всё
 * уходит в статические файлы, которые Capacitor кладёт в приложение.
 * Заголовки безопасности для статики не работают, поэтому ветка `headers`
 * остаётся только у веб-сборки.
 */
const exported = process.env.BUILD_TARGET === "apk";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: {
    agentUpgrade: "security",
  },
  ...(exported
    ? {
        output: "export" as const,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        async headers() {
          return [
            {
              source: "/(.*)",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "X-Frame-Options", value: "DENY" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(), geolocation=(self)",
                },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
