import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { readFileSync } from "node:fs";

// The version shown in More comes from package.json, so it always matches the build.
const APP_VERSION: string = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;

// index.html is the only precached file without a hash in its name. GitHub Pages lets browsers keep it for 10 minutes,
// so a new service worker could precache the OLD index.html from the HTTP cache. A per-build query string makes
// the precache request a different URL every build, so it always goes to the network.
const BUILD = Date.now().toString(36);
// CAP=1 builds the copy that goes inside the Android app: served from the app root, no service worker (the files are already on the phone).
const CAP = process.env.CAP === "1";
const INDEX = `index.html?v=${BUILD}`;

// The verse of the day is the biggest thing on the first screen and waits for the Quran font. Preload it so it downloads
// in parallel with the CSS instead of after it. The file name has a hash, so the link is added from the build output.
const preloadQuranFont = {
  name: "preload-quran-font",
  transformIndexHtml: {
    order: "post" as const,
    handler(_html: string, ctx: { bundle?: Record<string, unknown> }) {
      const file = Object.keys(ctx.bundle ?? {}).find((f) => /^amiri-quran-arabic-400-normal-.*\.woff2$/.test(f));
      if (!file) return [];
      return [{ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", crossorigin: "", href: `${CAP ? "/" : "/noor/"}${file}` }, injectTo: "head" as const }];
    },
  },
};

// The font packages list a woff copy next to every woff2. Every browser and Android WebView this app supports reads woff2, so the woff copies are dropped.
const woff2Only = {
  name: "woff2-only",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!/@fontsource\/.*\.css$/.test(id)) return null;
    return { code: code.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, ""), map: null };
  },
};

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(APP_VERSION) },
  resolve: CAP ? { alias: { "virtual:pwa-register": new URL("./src/pwa-stub.ts", import.meta.url).pathname } } : undefined,
  base: CAP ? "/" : "/noor/",
  build: {
    assetsDir: "", // flat output, so the site can be uploaded without folders
    rollupOptions: {
      output: {
        // React and the router change rarely. Their own file keeps the same name between releases, so an update only re-downloads the app code.
        manualChunks: (id: string) => (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id) ? "vendor" : undefined),
      },
    },
  },
  plugins: [
    react(),
    preloadQuranFont,
    woff2Only,
    tailwindcss(),
    ...(CAP ? [] : [VitePWA({
      registerType: "autoUpdate",
      injectRegister: false, // registered from main.tsx, a few seconds after the first screen, so the offline copy never competes with it
      manifest: {
        name: "نور · Noor",
        short_name: "نور",
        lang: "ar",
        dir: "rtl",
        display: "standalone",
        background_color: "#F7F1E7",
        theme_color: "#C79A4B",
        start_url: "/noor/",
        scope: "/noor/",
        id: "/noor/",
        icons: [
          { src: "1-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "2-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "3-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
      },
      includeAssets: ["4-apple-touch-icon.png"],
      workbox: {
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // the bundled Quran text chunks are 0.9 to 2.5 MB each, and must be in the offline copy
        navigateFallback: INDEX,
        manifestTransforms: [
          async (entries) => ({ manifest: entries.map((e) => (e.url === "index.html" ? { ...e, url: INDEX, revision: null } : e)), warnings: [] }),
        ],
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"], // fonts included, so the Quran script looks the same offline
        // Flat build output lists these twice (glob and includeAssets/manifest), which breaks the precache install. Keep the revisioned copy only.
        globIgnores: ["**/*latin-ext*", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "1-icon-192.png", "2-icon-512.png", "3-icon-maskable-512.png", "4-apple-touch-icon.png", "icon.svg"],
        runtimeCaching: [
          {
            // Downloaded surah audio. Files are put here by the Downloads screen; the cache is only read, never filled, by playback.
            urlPattern: ({ url }: { url: URL }) => url.hostname === "cdn.islamic.network",
            handler: "CacheFirst",
            options: { cacheName: "quran-audio" },
          },
          {
            urlPattern: /^https:\/\/api\.alquran\.cloud\/.*/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "quran-api" },
          },
        ],
      },
    })]),
  ],
});
