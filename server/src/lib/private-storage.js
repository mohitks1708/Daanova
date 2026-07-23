import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import environment from "../config/environment.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const localStorageRoot = path.resolve(
  currentDirectory,
  "../../storage/private",
);

const s3Client =
  environment.PRIVATE_STORAGE_DRIVER === "s3"
    ? new S3Client({
        region: environment.S3_REGION,
        endpoint: environment.S3_ENDPOINT,
        forcePathStyle: environment.S3_FORCE_PATH_STYLE,
      })
    : null;

function resolveLocalStoragePath(storageKey) {
  const absoluteFilePath = path.resolve(localStorageRoot, storageKey);
  const storagePrefix = `${localStorageRoot}${path.sep}`;

  if (!absoluteFilePath.startsWith(storagePrefix)) {
    throw new Error("Invalid private storage key");
  }

  return absoluteFilePath;
}

async function putPrivateObject({ storageKey, body, contentType }) {
  if (s3Client) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: environment.S3_BUCKET,
        Key: storageKey,
        Body: body,
        ContentType: contentType,
        ServerSideEncryption: "AES256",
      }),
    );
    return;
  }

  const absoluteFilePath = resolveLocalStoragePath(storageKey);
  await mkdir(path.dirname(absoluteFilePath), { recursive: true });
  await writeFile(absoluteFilePath, body);
}

async function getPrivateObject(storageKey) {
  if (s3Client) {
    try {
      const result = await s3Client.send(
        new GetObjectCommand({
          Bucket: environment.S3_BUCKET,
          Key: storageKey,
        }),
      );

      if (!result.Body) {
        return null;
      }

      return Buffer.from(await result.Body.transformToByteArray());
    } catch (error) {
      if (error?.$metadata?.httpStatusCode === 404) {
        return null;
      }

      throw error;
    }
  }

  try {
    return await readFile(resolveLocalStoragePath(storageKey));
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

async function deletePrivateObject(storageKey) {
  if (s3Client) {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: environment.S3_BUCKET,
        Key: storageKey,
      }),
    );
    return;
  }

  await unlink(resolveLocalStoragePath(storageKey)).catch((error) => {
    if (error.code !== "ENOENT") {
      throw error;
    }
  });
}

export {
  deletePrivateObject,
  getPrivateObject,
  putPrivateObject,
};
