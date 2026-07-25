/*
  Warnings:

  - Added the required column `fileSizeBytes` to the `documents` table without a default value. This is not possible if the table is not empty.
  - Added the required column `mimeType` to the `documents` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "failureReason" TEXT,
ADD COLUMN     "fileSizeBytes" INTEGER NOT NULL,
ADD COLUMN     "mimeType" TEXT NOT NULL,
ADD COLUMN     "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "documents_status_idx" ON "documents"("status");
