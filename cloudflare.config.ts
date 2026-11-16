import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    "name": "dragon-skies",
    "compatibilityDate": "2026-09-25",
    "workersDev": true,
    "previewUrls": true,
    "domains": ["dragon.liu.nz"],
    "observability": {
      "enabled": true
    },
    "assets": {
      "notFoundHandling": "single-page-application"
    }
  }
});
