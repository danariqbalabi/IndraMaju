import type { NextConfig } from "next";

const config: NextConfig = {
  // engine ditulis TS murni, jadi perlu ditranspile Next
  transpilePackages: ["@semaruang/engine", "@semaruang/server"],
};

export default config;
