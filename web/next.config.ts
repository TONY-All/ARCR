import type { NextConfig } from "next";
import { execSync } from "node:child_process";

const gitCommitDate = (() => {
  const fromEnv = process.env.NEXT_PUBLIC_GIT_COMMIT_DATE?.trim();
  if (fromEnv) return fromEnv;
  try {
    return execSync("git log -1 --format=%cI", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return new Date().toISOString();
  }
})();

const gitCommitSha = (() => {
  const fromEnv = process.env.NEXT_PUBLIC_GIT_COMMIT_SHA?.trim();
  if (fromEnv) return fromEnv;
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
})();

const nextConfig: NextConfig = {
  output: "standalone",
  trailingSlash: true,
  allowedDevOrigins: [
    "*.e2b.app",
    "*.e2b.dev",
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "192.168.50.81",
    "192.168.*.*",
  ],
  env: {
    NEXT_PUBLIC_GIT_COMMIT_DATE: gitCommitDate,
    NEXT_PUBLIC_GIT_COMMIT_SHA: gitCommitSha,
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION?.trim() || "v0.1.0-base",
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
