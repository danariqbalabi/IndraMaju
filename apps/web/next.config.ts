import type { NextConfig } from "next";

const config: NextConfig = {
  // engine ditulis TS murni, jadi perlu ditranspile Next
  transpilePackages: ["@indramaju/engine", "@indramaju/server"],
};

export default config;
