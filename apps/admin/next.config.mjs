/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverComponentsExternalPackages: ["@libsql/client"] },
  transpilePackages: ["@kekego/shared", "@kekego/validation"],
};

export default nextConfig;
