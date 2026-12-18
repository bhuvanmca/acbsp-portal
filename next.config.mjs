/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static site: `npm run build` writes plain files to out/ for Cloudflare Pages.
  output: 'export',
};

export default nextConfig;
