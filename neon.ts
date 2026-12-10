import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Postgres is provisioned by default for this Neon project.
  auth: false,
  // New development branches expire automatically.
  branch: (branch) => {
    if (branch.isDefault) return {};
    if (!branch.exists) return { ttl: "7d" };
    return {};
  },
});
