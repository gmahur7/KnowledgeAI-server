import { S3Client } from "@aws-sdk/client-s3";

import { env } from "../../config/env.js";

/**
 * B2's S3 endpoints are `https://s3.<region>.backblazeb2.com`, and the SDK's
 * region must match the one in the URL or every request fails to sign. Reading
 * it back off the endpoint keeps the two from drifting apart; B2_S3_REGION is
 * only needed to override a non-standard endpoint.
 */
function resolveRegion(): string {
  if (env.B2_S3_REGION) {
    return env.B2_S3_REGION;
  }

  const match = /^s3\.([^.]+)\.backblazeb2\.com$/.exec(
    new URL(env.B2_ENDPOINT).hostname,
  );
  if (!match?.[1]) {
    throw new Error(
      `Cannot derive a region from B2_ENDPOINT (${env.B2_ENDPOINT}). Set B2_S3_REGION explicitly.`,
    );
  }

  return match[1];
}

/**
 * Backblaze B2 speaks the S3 API, so it drives the standard S3 client pointed
 * at a B2 endpoint. `forcePathStyle` is required: B2 does not support
 * virtual-host bucket addressing.
 */
export const b2Client = new S3Client({
  region: resolveRegion(),
  endpoint: env.B2_ENDPOINT,
  forcePathStyle: true,
  tls: true,
  credentials: {
    accessKeyId: env.B2_KEY_ID,
    secretAccessKey: env.B2_APPLICATION_KEY,
  },
});

/** Releases pooled sockets. Call from the server's shutdown hook. */
export function destroyB2Client(): void {
  b2Client.destroy();
}
