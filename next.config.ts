import type { NextConfig } from "next";
const config: NextConfig = { poweredByHeader: false, outputFileTracingIncludes: { "/*": ["./database/schema.sql"] } };
export default config;
