import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output for the Docker image — bundles only the traced
  // production dependencies + a minimal server.js (deploy/README.md).
  output: "standalone",
};

export default nextConfig;
