-- AlterTable
ALTER TABLE "Doctor" ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Patient_doctorId_createdAt_idx" ON "Patient"("doctorId", "createdAt");

-- CreateIndex
CREATE INDEX "Chunk_status_createdAt_idx" ON "Chunk"("status", "createdAt");


-- Trigram indexes so substring search stays fast with a large medicine list.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "Medicine_brand_trgm" ON "Medicine" USING gin ("brand" gin_trgm_ops);
CREATE INDEX "Medicine_generic_trgm" ON "Medicine" USING gin ("generic" gin_trgm_ops);
CREATE INDEX "Patient_name_trgm" ON "Patient" USING gin ("name" gin_trgm_ops);
