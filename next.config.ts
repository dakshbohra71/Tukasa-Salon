import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Next 16 only allows quality 75 by default; the hero images ask for 85 and 90
    qualities: [75, 85, 90],
  },
};

export default nextConfig;
