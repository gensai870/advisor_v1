/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // ファイル（DOCX・PDF）の読み取りに使う。サーバー側でそのまま読み込む
  experimental: {
    serverComponentsExternalPackages: ["mammoth", "unpdf"],
  },
};

module.exports = nextConfig;
