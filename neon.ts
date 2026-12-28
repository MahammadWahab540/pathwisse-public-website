import { defineConfig } from "@neon/config/v1";

/** What this site uses on Neon. `neon deploy --env .env.local` makes the branch match this file. */
export default defineConfig({
  auth: false,
  aiGateway: true,
  // Pictures from the studio. Private: visitors get them through the site at /media/…
  buckets: { uploads: { access: "private" } },
  functions: {
    studio: {
      name: "Studio services",
      source: "./functions/studio.mjs",
      env: {
        STUDIO_SECRET: { value: process.env.NEON_STUDIO_SECRET, required: true },
        AI_MODEL: { value: process.env.AI_MODEL, required: false, onUndefined: "skip" },
      },
    },
  },
  branch: (branch) => (!branch.isDefault && !branch.exists ? { ttl: "7d" } : {}),
});
