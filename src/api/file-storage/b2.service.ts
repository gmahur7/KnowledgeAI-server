import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3ServiceException,
  type S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { StatusCodes } from "http-status-codes";

import { logger } from "../../infra/logging/logger.js";
import { AppError } from "../../shared/errors/app-error.js";
import type {
  FileMetadataResponse,
  FileUploadResponse,
  PresignedPutUrlResponse,
} from "./file.types.js";

export interface B2Config {
  bucketName: string;
  endpoint: string;
  presignTtlSeconds: number;
}

const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

export class B2Service {
  constructor(
    private readonly client: S3Client,
    private readonly config: B2Config,
  ) {}

  async uploadFile(params: {
    buffer: Buffer;
    originalName: string;
    mimeType: string;
  }): Promise<FileUploadResponse> {
    const ext = path.extname(params.originalName).toLowerCase();
    const key = `${randomUUID()}${ext}`;

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
          Body: params.buffer,
          ContentType: params.mimeType,
        }),
      );

      return {
        key,
        url: this.buildPublicObjectUrl(key),
        contentType: params.mimeType,
        size: params.buffer.length,
      };
    } catch (error) {
      throw this.toAppError(error, "Failed to upload file to storage.", key);
    }
  }

  async getFileMetadata(key: string): Promise<FileMetadataResponse> {
    try {
      const out = await this.client.send(
        new HeadObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
      );

      return {
        key,
        contentType: out.ContentType,
        contentLength: out.ContentLength,
        lastModified: out.LastModified?.toISOString(),
        etag: out.ETag,
      };
    } catch (error) {
      throw this.toAppError(error, "Failed to read file metadata.", key);
    }
  }

  async downloadFile(key: string): Promise<Buffer> {
    try {
      const out = await this.client.send(
        new GetObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
      );

      const bytes = await out.Body?.transformToByteArray();
      if (!bytes) {
        throw new AppError("File body is empty.", StatusCodes.NOT_FOUND);
      }

      return Buffer.from(bytes);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw this.toAppError(error, "Failed to download file from storage.", key);
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
      );
    } catch (error) {
      throw this.toAppError(error, "Failed to delete file from storage.", key);
    }
  }

  async getPresignedPutUrl(extension: string): Promise<PresignedPutUrlResponse> {
    const ext = extension.toLowerCase();
    const contentType = this.extensionToContentType(ext);
    const key = `${randomUUID()}${ext}`;
    const expiresIn = this.config.presignTtlSeconds;

    try {
      const url = await getSignedUrl(
        this.client,
        new PutObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
          ContentType: contentType,
        }),
        { expiresIn },
      );

      return {
        url,
        key,
        contentType,
        expiresIn,
        publicUrl: this.buildPublicObjectUrl(key),
      };
    } catch (error) {
      throw this.toAppError(error, "Failed to create presigned upload URL.", key);
    }
  }

  private buildPublicObjectUrl(key: string): string {
    const base = this.config.endpoint.replace(/\/$/, "");
    return `${base}/${this.config.bucketName}/${encodeURIComponent(key)}`;
  }

  private extensionToContentType(ext: string): string {
    const contentType = EXTENSION_CONTENT_TYPES[ext];
    if (!contentType) {
      throw new AppError("Unsupported file extension.", StatusCodes.BAD_REQUEST);
    }
    return contentType;
  }

  private toAppError(error: unknown, fallbackMessage: string, key: string): AppError {
    logger.error(
      { err: error, key, bucket: this.config.bucketName },
      fallbackMessage,
    );

    if (error instanceof S3ServiceException) {
      const httpCode = error.$metadata.httpStatusCode;

      if (httpCode === 404) {
        return new AppError("File not found.", StatusCodes.NOT_FOUND);
      }

      if (
        error.name === "InvalidAccessKeyId" ||
        error.name === "SignatureDoesNotMatch" ||
        error.name === "InvalidToken"
      ) {
        return new AppError(
          "Backblaze B2 rejected this request (credentials or signing). Check that the key id is the application keyID from the console (e.g. 005…), that the application key is the secret shown only when the key was created, and that the endpoint is the S3 URL for that bucket. The client region must match the endpoint.",
          StatusCodes.FORBIDDEN,
        );
      }

      if (httpCode === 403) {
        return new AppError(
          "Storage access was denied. Check the application key capabilities (e.g. writeFiles, readFiles), the bucket name, and the endpoint (S3 URL from Bucket Settings; the region in the URL must match the bucket).",
          StatusCodes.FORBIDDEN,
        );
      }
    }

    return new AppError(fallbackMessage, StatusCodes.INTERNAL_SERVER_ERROR);
  }
}
