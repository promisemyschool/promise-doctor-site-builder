-- Assistants now sign in with a mobile number. An assistant added before this has none, so this step
-- stops if any exist: remove them first, then add them again with their number.
-- DropIndex
DROP INDEX "Appointment_doctorId_day_serial_key";

-- DropIndex
DROP INDEX "Assistant_username_key";

-- AlterTable
ALTER TABLE "Assistant" DROP COLUMN "name",
DROP COLUMN "username",
ADD COLUMN     "mobile" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "chamberId" TEXT;

-- AlterTable
ALTER TABLE "Doctor" ADD COLUMN     "chamberId" TEXT;

-- AlterTable
ALTER TABLE "Medicine" ADD COLUMN     "sourceId" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "chamberId" TEXT;

-- CreateTable
CREATE TABLE "Chamber" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "schedule" JSONB,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Chamber_pkey" PRIMARY KEY ("id")
);

-- Every doctor's chamber details, hours, visits and bookings move into a first chamber.
INSERT INTO "Chamber" ("id", "doctorId", "name", "address", "phone", "schedule")
SELECT gen_random_uuid()::text, d."id", d."chamberName", d."chamberAddress", d."phone", s."schedule"
FROM "Doctor" d LEFT JOIN "Settings" s ON s."doctorId" = d."id";
UPDATE "Doctor" d SET "chamberId" = c."id" FROM "Chamber" c WHERE c."doctorId" = d."id";
UPDATE "Session" x SET "chamberId" = c."id" FROM "Chamber" c WHERE c."doctorId" = x."doctorId";
UPDATE "Appointment" x SET "chamberId" = c."id" FROM "Chamber" c WHERE c."doctorId" = x."doctorId";
ALTER TABLE "Appointment" ALTER COLUMN "chamberId" SET NOT NULL;
ALTER TABLE "Doctor" DROP COLUMN "chamberAddress", DROP COLUMN "chamberName";
ALTER TABLE "Settings" DROP COLUMN "schedule";

-- CreateTable
CREATE TABLE "DoctorItem" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "data" JSONB,
    "own" BOOLEAN NOT NULL DEFAULT false,
    "pinned" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DoctorItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogTest" (
    "sourceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "CatalogTest_pkey" PRIMARY KEY ("sourceId")
);

-- CreateTable
CREATE TABLE "CatalogSync" (
    "id" TEXT NOT NULL,
    "okAt" TIMESTAMP(3),
    "triedAt" TIMESTAMP(3),
    "error" TEXT NOT NULL DEFAULT '',
    "medicines" INTEGER NOT NULL DEFAULT 0,
    "tests" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CatalogSync_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_AssistantToChamber" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AssistantToChamber_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "Chamber_doctorId_idx" ON "Chamber"("doctorId");

-- CreateIndex
CREATE UNIQUE INDEX "DoctorItem_doctorId_kind_text_key" ON "DoctorItem"("doctorId", "kind", "text");

-- CreateIndex
CREATE INDEX "_AssistantToChamber_B_index" ON "_AssistantToChamber"("B");

-- CreateIndex
CREATE INDEX "Appointment_doctorId_day_idx" ON "Appointment"("doctorId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "Appointment_chamberId_day_serial_key" ON "Appointment"("chamberId", "day", "serial");

-- CreateIndex
CREATE UNIQUE INDEX "Assistant_mobile_key" ON "Assistant"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "Medicine_sourceId_key" ON "Medicine"("sourceId");

-- CreateIndex
CREATE INDEX "Medicine_doctorId_idx" ON "Medicine"("doctorId");

-- AddForeignKey
ALTER TABLE "Chamber" ADD CONSTRAINT "Chamber_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoctorItem" ADD CONSTRAINT "DoctorItem_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_chamberId_fkey" FOREIGN KEY ("chamberId") REFERENCES "Chamber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_chamberId_fkey" FOREIGN KEY ("chamberId") REFERENCES "Chamber"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AssistantToChamber" ADD CONSTRAINT "_AssistantToChamber_A_fkey" FOREIGN KEY ("A") REFERENCES "Assistant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AssistantToChamber" ADD CONSTRAINT "_AssistantToChamber_B_fkey" FOREIGN KEY ("B") REFERENCES "Chamber"("id") ON DELETE CASCADE ON UPDATE CASCADE;

