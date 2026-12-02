import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Retired modules (Dec 2026 revival). Old links land on the closest real replacement.
      { source: "/ideas", destination: "/guide/validate", permanent: true },
      { source: "/ideas/:path*", destination: "/guide/validate", permanent: true },
      { source: "/match", destination: "/startups?help=co-founder", permanent: true },
      { source: "/match/:path*", destination: "/startups?help=co-founder", permanent: true },
      { source: "/b2b", destination: "/startups", permanent: true },
      { source: "/b2b/:path*", destination: "/startups", permanent: true },
      // The knowledge hub is now one "Resources" page.
      { source: "/knowledge", destination: "/resources", permanent: true },
      { source: "/knowledge/:path*", destination: "/resources", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
