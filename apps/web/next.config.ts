import type { NextConfig } from "next"
import path from "node:path"

const nextConfig: NextConfig = {
  transpilePackages: [
    "@minicheck/presets",
    "@minicheck/types",
    "@minicheck/weather",
    "@minicheck/convex",
  ],
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },
}

export default nextConfig
