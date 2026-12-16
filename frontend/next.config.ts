import type { NextConfig } from "next";

const backendOrigin =
  process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000";
const hostedDemo =
  (process.env.VERCEL === "1" || process.env.NETLIFY === "true") &&
  process.env.SHOPPILOT_LIVE_WORKSPACE !== "true";
const demoRoutes = {
  settings: "/",
  dashboard: "/",
  inventory: "/inventory",
  finance: "/finance",
  "decision-lab": "/decision-lab",
  agents: "/decision-lab",
  "decision-war-room": "/decision-lab",
  procurement: "/decision-lab",
  demand: "/",
  marketing: "/",
  copilot: "/",
  reports: "/",
} as const;

const nextConfig: NextConfig = {
  // Three CPU reviews can take up to 300s before the final hosted call.
  ...(process.env.SHOPPILOT_TRAINED_REVIEWS === "true"
    ? { experimental: { proxyTimeout: 420_000 } }
    : {}),
  poweredByHeader: false,
  async redirects() {
    if (!hostedDemo) return [];
    return Object.entries(demoRoutes).map(([page, route]) => ({
      source: `/${page}`,
      destination: `/demo/index.html#${route}`,
      permanent: false,
    }));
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
