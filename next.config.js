/** @type {import('next').NextConfig} */
const nextConfig = {
  // No external font fetching – system font stack only
  optimizeFonts: false,
  // Required for Docker standalone output
  output: "standalone",
};

module.exports = nextConfig;
