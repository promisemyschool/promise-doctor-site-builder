ALTER TABLE "Session" ADD COLUMN "crmAppointmentId" TEXT;
CREATE UNIQUE INDEX "Session_doctorId_crmAppointmentId_key" ON "Session" ("doctorId", "crmAppointmentId");
