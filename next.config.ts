import type { NextConfig } from "next";

// Every page shows one person's live data, so pages are rendered per request.
const nextConfig: NextConfig = {
  // The badge would sit on the glass bar on phones.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
