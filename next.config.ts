import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config, { webpack }) => {
    // satellite.js ships an optional WASM-accelerated SGP4 backend behind
    // dynamic `import('#wasm-single-thread' | '#wasm-multi-thread')` calls.
    // We only use the pure-JS propagator, but webpack still tries to bundle
    // those Node-only WASM loaders (which pull in node:module /
    // node:worker_threads) unless explicitly ignored.
    config.plugins.push(
      new webpack.IgnorePlugin({
        resourceRegExp: /^#wasm-(single|multi)-thread$/,
      })
    );
    return config;
  },
};

export default nextConfig;
