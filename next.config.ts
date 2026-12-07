import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output keeps the Coolify image small (see Dockerfile).
  output: "standalone",
  experimental: {
    serverActions: {
      // Display pictures and manual wishlist photos are sent through server actions.
      bodySizeLimit: "10mb",
    },
  },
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
