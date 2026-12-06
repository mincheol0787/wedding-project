import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    serverActions: {
      bodySizeLimit: "10mb"
    }
  },
  // Vercel 함수는 rhel 엔진만 쓰면 된다. 폴더 전체를 넣으면 함수마다 수십 MB가 따라간다.
  outputFileTracingIncludes: {
    "/*": ["./node_modules/.prisma/client/libquery_engine-rhel-openssl-3.0.x.so.node"]
  },
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/.prisma/client/libquery_engine-debian-openssl-3.0.x.so.node",
      "./node_modules/.prisma/client/query_engine_bg.wasm",
      "./node_modules/@prisma/engines/**",
      "./node_modules/prisma/**",
      "./node_modules/remotion/**",
      "./node_modules/@remotion/**",
      "./node_modules/@aws-sdk/**"
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**"
      }
    ]
  }
};

export default nextConfig;
