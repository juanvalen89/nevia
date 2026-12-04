import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nevia/motor"],
  serverExternalPackages: ["sharp", "@react-pdf/renderer"],
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
  webpack: (config) => {
    // El motor usa imports ESM con extensión .js que apuntan a archivos .ts.
    config.resolve.extensionAlias = { ".js": [".ts", ".js"] };
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
