/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // Next 15: opt-in to React 19 compiler (optional, safe to include)
  experimental: {},
};

module.exports = nextConfig;
