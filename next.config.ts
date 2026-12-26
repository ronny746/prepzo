import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // The JEE Main series was renamed from "Shakti" to "Josh", which changed its
  // address. The banners and links already shared still use the old one.
  // Temporary (307), so browsers do not remember it if the name changes again.
  async redirects() {
    return [
      {
        source: "/explore-courses/shakti-test-series-jee-main-2027",
        destination: "/explore-courses/josh-test-series-jee-main-2027",
        permanent: false,
      },
    ];
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
