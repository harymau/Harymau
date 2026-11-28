import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit loads its standard-font metrics from disk at runtime
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: { "/api/reports/[id]/pdf": ["./node_modules/pdfkit/js/data/**"] },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
