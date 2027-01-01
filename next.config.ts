import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray lockfile in a parent dir otherwise makes
  // Turbopack treat the whole home directory as the project root.
  turbopack: {
    root: __dirname,
  },
  // Sharp loads libvips at runtime. Include the shared library in the image function.
  outputFileTracingIncludes: {
    "/api/tenants/*/assets/*/images": ["./node_modules/@img/sharp-libvips-*/lib/libvips-cpp*"],
  },
};

export default nextConfig;
