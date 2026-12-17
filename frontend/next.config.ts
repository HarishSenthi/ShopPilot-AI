import type { NextConfig } from "next";

const backendOrigin =
  process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000";
const nextConfig: NextConfig = {
  // Three CPU reviews can take up to 300s before the final hosted call.
  ...(process.env.SHOPPILOT_TRAINED_REVIEWS === "true"
    ? { experimental: { proxyTimeout: 420_000 } }
    : {}),
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }];
  },
  async rewrites() {
    return [
      {
        source: "/api/marketing/:path*",
        destination: `${backendOrigin}/api/marketing/:path*`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
      {
        source: "/health",
        destination: `${backendOrigin}/health`,
      },
    ];
  },
};

export default nextConfig;
