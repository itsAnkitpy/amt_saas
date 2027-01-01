import { createHash } from "node:crypto";

// NEXT_PUBLIC_APP_URL is shared across deployments. Pin the preview Neon endpoint
// and database name instead. This fingerprint excludes all credentials.
const stagingDatabase = "c3d5a6b566b34d6330e25e9c575b63279c29bd89400e459ca6a1b1a090a33643";

export function assertStaging(branch: string, env: Record<string, string | undefined>) {
    if (branch !== "staging" || (env.VERCEL_GIT_COMMIT_REF && env.VERCEL_GIT_COMMIT_REF !== "staging")) {
        throw new Error("The demo requires the staging branch.");
    }
    if (env.VERCEL_ENV !== "preview" || !env.DATABASE_URL || !env.BLOB_STORE_ID) {
        throw new Error("The Vercel preview database and private Blob store are required.");
    }
    const url = new URL(env.DATABASE_URL);
    const fingerprint = createHash("sha256").update(url.hostname + url.pathname).digest("hex");
    if (fingerprint !== stagingDatabase) throw new Error("Database does not match staging.");
}
