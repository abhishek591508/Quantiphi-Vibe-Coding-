import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The browser talks only to this dev server. /api and nothing else is forwarded
// to Express. The login cookie is then set for localhost:5173, so it is sent
// automatically. A direct call from :5173 to :5000 would be cross-origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
