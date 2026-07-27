import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@zoneforge/ui', '@zoneforge/types'],
  async rewrites() {
    const api = process.env.API_URL ?? 'http://localhost:4000';
    return [
      {
        source: '/api/:path*',
        destination: `${api}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
