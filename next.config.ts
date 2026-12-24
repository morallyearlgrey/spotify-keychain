import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: { "/api/firmware": ["./firmware/**/*"] },
};
export default nextConfig;
