// @ts-check
import { defineConfig } from 'astro/config';
import path from 'path';

import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  //site: "https://omnitask.harryskerritt.co.uk",
  site: "http://localhost:4321",
  devToolbar: { enabled: false },

  vite: {
    server: {
      allowedHosts: ["omni-task"]
    },
    css: {
      preprocessorOptions: {
        scss: {
          loadPaths: [path.resolve('./src/styles')],
          additionalData: `@use "variables" as *;`
        }
      }
    },
  },
});