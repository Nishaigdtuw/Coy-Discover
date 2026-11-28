import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  outputFileTracingIncludes: { "/*": ["./database/schema.sql"] },
};

export default config;
