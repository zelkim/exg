import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "./env";

const globalForS3 = globalThis as unknown as { __exgS3?: S3Client; __exgBucketReady?: Promise<void> };

export function s3(): S3Client {
  globalForS3.__exgS3 ??= new S3Client({
    endpoint: env.s3.endpoint,
    region: env.s3.region,
    forcePathStyle: true,
    credentials: { accessKeyId: env.s3.accessKeyId, secretAccessKey: env.s3.secretAccessKey },
  });
  return globalForS3.__exgS3;
}

/** Creates the bucket on first use, so a fresh SeaweedFS needs no init step. */
function ensureBucket(): Promise<void> {
  globalForS3.__exgBucketReady ??= (async () => {
    const Bucket = env.s3.bucket;
    try {
      await s3().send(new HeadBucketCommand({ Bucket }));
    } catch {
      try {
        await s3().send(new CreateBucketCommand({ Bucket }));
      } catch (error) {
        const name = (error as { name?: string }).name;
        if (name !== "BucketAlreadyOwnedByYou" && name !== "BucketAlreadyExists") throw error;
      }
    }
  })().catch((error) => {
    globalForS3.__exgBucketReady = undefined; // retry next time
    throw error;
  });
  return globalForS3.__exgBucketReady;
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  await ensureBucket();
  await s3().send(
    new PutObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

/** Null when the object does not exist. */
export async function getObject(key: string) {
  await ensureBucket();
  try {
    const out = await s3().send(new GetObjectCommand({ Bucket: env.s3.bucket, Key: key }));
    if (!out.Body) return null;
    return { body: out.Body, contentType: out.ContentType, contentLength: out.ContentLength };
  } catch (error) {
    const name = (error as { name?: string }).name;
    if (name === "NoSuchKey" || name === "NotFound") return null;
    throw error;
  }
}

/** Best effort: a leftover object is harmless, so failures are only logged. */
export async function deleteObject(key: string | null | undefined): Promise<void> {
  if (!key) return;
  try {
    await s3().send(new DeleteObjectCommand({ Bucket: env.s3.bucket, Key: key }));
  } catch (error) {
    console.error(`[s3] could not delete ${key}`, error);
  }
}
