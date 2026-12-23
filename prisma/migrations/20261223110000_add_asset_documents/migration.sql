-- CreateEnum
CREATE TYPE "AssetDocumentType" AS ENUM ('CALIBRATION_CERTIFICATE', 'SERVICE_REPORT', 'INVOICE', 'WARRANTY', 'MANUAL', 'OTHER');

-- AlterEnum
ALTER TYPE "AssetAction" ADD VALUE 'DOCUMENT_ADDED';
ALTER TYPE "AssetAction" ADD VALUE 'DOCUMENT_REMOVED';

-- CreateTable
CREATE TABLE "asset_documents" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "maintenanceJobId" TEXT,
    "documentType" "AssetDocumentType" NOT NULL DEFAULT 'OTHER',
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "uploadedByName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asset_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "asset_documents_assetId_idx" ON "asset_documents"("assetId");

-- CreateIndex
CREATE INDEX "asset_documents_tenantId_idx" ON "asset_documents"("tenantId");

-- CreateIndex
CREATE INDEX "asset_documents_maintenanceJobId_idx" ON "asset_documents"("maintenanceJobId");

-- AddForeignKey
ALTER TABLE "asset_documents" ADD CONSTRAINT "asset_documents_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_documents" ADD CONSTRAINT "asset_documents_maintenanceJobId_fkey" FOREIGN KEY ("maintenanceJobId") REFERENCES "maintenance_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
