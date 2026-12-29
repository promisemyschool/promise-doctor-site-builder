import type { Prescription as Row } from '@prisma/client';
import { Prescription, PrintLayout, defaultLayout, prescriptionHtml } from '@docpress/shared';
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { root, saveFile, unseal } from './audio-store';
import { sha256 } from './codes';
import { db, serial } from './core';
import { htmlToPdf } from './pdf';

/**
 * Finalized prescriptions as files: <UPLOAD_DIR>/prescriptions/<doctor>/<prescription>/
 * prescription.json, patient-*.pdf (what patients get) and print-*.pdf (the doctor's own print setup).
 * The database stays the source of truth; any missing file is made again on demand.
 */
const doctorDir = (doctorId: string) => join(root(), 'prescriptions', doctorId);
const asPrescription = (rx: Row) => JSON.parse(JSON.stringify(rx)) as Prescription;

export async function printLayout(doctorId: string): Promise<PrintLayout> {
  const saved = (await db.settings.findUnique({ where: { doctorId } }))?.print as Partial<PrintLayout> | null | undefined;
  const base = defaultLayout();
  return saved ? { ...base, ...saved, show: { ...base.show, ...saved.show } } : base;
}

export function rxPdf(row: Row, doctorId: string, layout?: PrintLayout): Promise<Buffer> {
  const rx = asPrescription(row);
  const html = prescriptionHtml(rx, layout);
  const dir = join(doctorDir(doctorId), rx.id);
  // Named after its content, so a changed layout or template never serves an old file.
  const name = `${layout ? 'print' : 'patient'}-${sha256(html).slice(0, 16)}.pdf`;
  return serial(`files:${doctorId}`, async () => {
    const path = join(dir, name);
    if (existsSync(path)) return unseal(await readFile(path));
    const pdf = await htmlToPdf(html);
    await saveFile(dir, name, pdf);
    return pdf;
  });
}

export async function archive(row: Row, doctorId: string) {
  await serial(`files:${doctorId}`, () => saveFile(join(doctorDir(doctorId), row.id), 'prescription.json', Buffer.from(JSON.stringify(asPrescription(row), null, 2))));
  await rxPdf(row, doctorId);
}

export const removeFiles = (doctorId: string) => serial(`files:${doctorId}`, () => rm(doctorDir(doctorId), { recursive: true, force: true }));
