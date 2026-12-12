/** @type {import('next').NextConfig} */

// Signed-in app pages: keep them out of search engines.
const PRIVATE_PATHS = ['admin', 'dfp', 'integrations', 'merchant', 'payments', 'reports', 'settings', 'warehouse', 'login'];

const nextConfig = {
  // When NEXT_PUBLIC_API_URL is "/api", the browser calls the API on the same
  // origin and Next forwards it to the backend (API_INTERNAL_URL). Used in Docker.
  async rewrites() {
    const target = process.env.API_INTERNAL_URL;
    return target ? [{ source: '/api/:path*', destination: `${target}/:path*` }] : [];
  },
  async headers() {
    return [
      ...PRIVATE_PATHS.flatMap((p) => [`/${p}`, `/${p}/:path*`]).map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      {
        source: '/:file(og-image.jpg|icon-192.png|icon-512.png|icon-maskable-512.png|logo.png)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
      },
      {
        source: '/llms.txt',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
    ];
  },
};

export default nextConfig;
