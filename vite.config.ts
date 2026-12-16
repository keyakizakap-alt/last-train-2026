import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";

/**
 * ビルド時に Content-Security-Policy を meta 要素で埋め込む。
 * GitHub Pages はレスポンスヘッダーを設定できないため、ここで最低限の方針を与える。
 * Supabase を使うビルドでは、そのプロジェクトのオリジンだけに通信先を絞る。
 */
function csp(): Plugin {
  let connect = "'self'",
    build = false;
  return {
    name: "train-csp",
    configResolved(config) {
      build = config.command === "build";
      const url = config.env.VITE_SUPABASE_URL;
      if (url) {
        const u = new URL(url);
        if (u.protocol !== "https:")
          throw Error("VITE_SUPABASE_URL must be https");
        connect += " " + u.origin;
      }
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const tag = /\s*<meta http-equiv="Content-Security-Policy" content="%TRAIN_CSP%" \/>/;
        if (!tag.test(html)) throw Error("CSP placeholder missing");
        // 開発サーバーは HMR のため方針を付けない
        if (!build) return html.replace(tag, "");
        const policy = [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self'",
          "connect-src " + connect,
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join("; ");
        return html.replace("%TRAIN_CSP%", policy);
      },
    },
  };
}

export default defineConfig({
  root: "web",
  base: "./",
  plugins: [tailwindcss(), csp()],
  build: { outDir: "../dist", emptyOutDir: true },
});
