import { defineConfig } from "@supatype/cli";

export default defineConfig({
  project: { name: "cpd-portal" },
  provider: "docker",
  database: { provider: "docker" },
  server: { mode: "dev" },
  app: { mode: "static", static_dir: "./dist" },
  build: { framework: "vite", buildCommand: "bun run build", outputDirectory: "dist" },
  schema: { path: "schema/index.ts", pg_schema: "public" },
  output: { types: "types/database.ts", client: "supatype/generated/index.d.ts" },
  auth: { disableSignup: true },
  services: { storage: false, graphql: false },
  realtime: { channels: "declared" },
});
