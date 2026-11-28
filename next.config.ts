import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  outputFileTracingIncludes: { "/*": ["./database/schema.sql"] },
};

export default config;
