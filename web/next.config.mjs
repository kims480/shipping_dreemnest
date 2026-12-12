/** @type {import('next').NextConfig} */
const nextConfig = {
  // When NEXT_PUBLIC_API_URL is "/api", the browser calls the API on the same
  // origin and Next forwards it to the backend (API_INTERNAL_URL). Used in Docker.
  async rewrites() {
    const target = process.env.API_INTERNAL_URL;
    return target ? [{ source: '/api/:path*', destination: `${target}/:path*` }] : [];
  },
};

export default nextConfig;
