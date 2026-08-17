import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emits a minimal, self-contained server build (.next/standalone) with
  // only the files needed at runtime — required for the production Docker image.
  output: "standalone",
  // This app lives in an npm-workspaces monorepo (apps/web) — pin the file
  // tracing root to the repo root so it doesn't get inferred from some
  // higher ancestor directory on disk.
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
