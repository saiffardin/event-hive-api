import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"], // start from here and follow every import
  format: ["esm"], // matches "type": "module"
  target: "node22", // matches your engines field
  outDir: "dist",
  clean: true, // empty dist/ before each build
  sourcemap: true, // stack traces point to your .ts lines
});
