import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.API_BACKEND_URL || "http://127.0.0.1:5174";
  const proxy = {
    target, changeOrigin: true,
    configure(proxy: import("vite").HttpProxy.ProxyServer) {
      proxy.on("proxyReq", (request) => request.removeHeader("origin"));
    },
  };
  return {
    base: env.VITE_BASE_PATH || "/",
    plugins: [react()],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: { "/api": proxy, "/common": proxy } },
    preview: { host: "127.0.0.1", port: 4173, strictPort: true, proxy: { "/api": proxy, "/common": proxy } },
  };
});
