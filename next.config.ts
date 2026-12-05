import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/export/html": ["./lib/article-template/master-template.html"],
  },
};

export default nextConfig;
