import type { NextConfig } from "next";

const nextConfig: NextConfig = {
<<<<<<< HEAD
  // Standalone output untuk deployment container.
  output: "standalone",
=======
  // Hanya untuk image Docker: server.js mandiri tanpa node_modules penuh (Vercel tidak butuh ini).
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
>>>>>>> 8e5e9697814c991b961e7efe1bcb2b6e3d7d8393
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
