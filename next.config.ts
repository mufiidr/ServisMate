import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hanya untuk image Docker: server.js mandiri tanpa node_modules penuh (Vercel tidak butuh ini).
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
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
