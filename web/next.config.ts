import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;

module.exports = {
  experimental: {
    turbo: {
      rules: {
        // Allow MediaPipe CDN
        '*.js': { sideEffects: false },
      },
    },
  },
};
