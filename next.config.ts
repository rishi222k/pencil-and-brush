import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // so a recording on this computer shows only the app
  cacheComponents: true,
  partialPrefetching: true,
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
