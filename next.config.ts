import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.ctfassets.net",
      },
    ],
  },
  async redirects() {
    return [
      // The post's slug was published with a typo; keep old links working.
      {
        source: "/blog/my-digitial-twin",
        destination: "/blog/my-digital-twin",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
