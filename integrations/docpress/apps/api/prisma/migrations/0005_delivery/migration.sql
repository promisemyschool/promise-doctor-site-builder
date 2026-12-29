ALTER TABLE "Patient" ADD COLUMN "email" TEXT NOT NULL DEFAULT '';

CREATE TABLE "Settings" (
    "doctorId" TEXT NOT NULL,
    "print" JSONB,
    "delivery" JSONB,
    CONSTRAINT "Settings_pkey" PRIMARY KEY ("doctorId")
);

CREATE TABLE "Delivery" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "error" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Prescription_finalizedAt_idx" ON "Prescription"("finalizedAt");
CREATE INDEX "Delivery_prescriptionId_createdAt_idx" ON "Delivery"("prescriptionId", "createdAt");
CREATE INDEX "Delivery_doctorId_idx" ON "Delivery"("doctorId");

ALTER TABLE "Settings" ADD CONSTRAINT "Settings_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "Prescription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
