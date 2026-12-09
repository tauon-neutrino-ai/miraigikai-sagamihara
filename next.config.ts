import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // ふりがな用の形態素解析（kuromoji）はサーバーで動かし、辞書ファイルを関数に含める
  serverExternalPackages: ["kuromoji"],
  outputFileTracingIncludes: {
    "/api/furigana": ["./node_modules/kuromoji/dict/**/*"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
