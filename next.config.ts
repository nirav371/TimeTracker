import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev-only "N" badge defaults to bottom-left, on top of the sidebar's
  // Capture button and footer links. Errors still surface wherever it sits.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
