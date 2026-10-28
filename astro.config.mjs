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
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "${path.resolve('./src/styles/variables')}" as *;`
        }
      }
    },
  },

});