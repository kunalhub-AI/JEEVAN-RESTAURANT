import type { NextConfig } from "next";
import path from "path";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const pagesBasePath = "/JEEVAN-RESTAURANT";

const LEGACY_JPG_TO_WEBP: Array<[string, string]> = [
  ["punjabi-paneer.jpg", "paneer-kadhai.webp"],
  ["paneer-butter-masala.jpg", "paneer-butter-masala.webp"],
  ["paneer-tikka.jpg", "paneer-tikka-masala.webp"],
  ["veg-kolhapuri.jpg", "veg-kolahapuri.webp"],
  ["maharashtrian-thali.jpg", "maharashtrian-thali.webp"],
  ["paratha-roti.jpg", "aloo-paratha.webp"],
  ["dal-tadka.jpg", "dal-tadka.webp"],
  ["veg-biryani.jpg", "veg-bryani.webp"],
  ["chinese-starters.jpg", "paneer-chilli.webp"],
  ["chinese-noodles.jpg", "veg-hakka-noodles.webp"],
  ["snacks-starters.jpg", "kothambir-vadi.webp"],
  ["pav-bhaji.jpg", "pav-bhaji.webp"],
  ["raita-papad-soup.jpg", "masala-papad.webp"],
];

const nextConfig: NextConfig = {
  ...(isGitHubPages
    ? {
        output: "export" as const,
        basePath: pagesBasePath,
        trailingSlash: true,
        env: {
          NEXT_PUBLIC_BASE_PATH: pagesBasePath,
        },
      }
    : {}),
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["sharp", "bcryptjs"],
  outputFileTracingRoot: path.join(__dirname),
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = config.externals || [];
      if (Array.isArray(config.externals)) {
        config.externals.push({ "node:sqlite": "commonjs node:sqlite" });
      }
    }
    return config;
  },
  ...(!isGitHubPages
    ? {
        async rewrites() {
          return LEGACY_JPG_TO_WEBP.map(([oldJpg, newWebp]) => ({
            source: `/images/${oldJpg}`,
            destination: `/images/${newWebp}`,
          }));
        },
      }
    : {}),
};

export default nextConfig;
