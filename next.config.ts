import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    localPatterns: [
      // Versioned Day/Night banners (cache-bust; see DayNightCompare.tsx).
      { pathname: "/images/*-viewbanner.png", search: "?v=20261014" },
      // Every other local image, without a query string (Next.js default).
      { pathname: "/**", search: "" },
    ],
  },
};

export default nextConfig;
