import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// Lets a phone on the same Wi-Fi use the dev server through this computer's own address.
const ownAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: ownAddresses,
  // The game reads its pictures from disk, so they have to be sent along with its code.
  outputFileTracingIncludes: { "/*": ["./matchbook-art/*.jpg"] },
};

export default nextConfig;
