const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: true,
  images: { unoptimized: process.env.PORTFOLIO_EXPORT === "1" },
  async headers() { if (process.env.PORTFOLIO_EXPORT === "1") return []; return [ { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }, { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }, { source: "/models/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] } ]; },
  ...(process.env.PORTFOLIO_EXPORT === "1" ? { output: "export" } : {}),
};

export default nextConfig;
