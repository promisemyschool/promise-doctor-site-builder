import { ApiError, Prescription, prescriptionHtml } from '@docpress/shared';
import { api } from './api';

/** Prints without leaving the page. */
function printFrame(set: (f: HTMLIFrameElement) => void, fallbackUrl?: string) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  f.onload = () => setTimeout(() => {
    try { f.contentWindow!.focus(); f.contentWindow!.print(); } catch { if (fallbackUrl) window.open(fallbackUrl, '_blank'); }
  }, 300);
  set(f);
  document.body.append(f);
  // The print dialog may stay open for a while.
  setTimeout(() => { f.remove(); if (fallbackUrl) URL.revokeObjectURL(fallbackUrl); }, 10 * 60_000);
}
export function printBlob(pdf: Blob) {
  const url = URL.createObjectURL(pdf);
  printFrame((f) => { f.src = url; }, url);
}

/** Uses the server's PDF so web and phone print the same; without one, the browser lays the page out. */
export async function printPrescription(rx: Prescription) {
  try {
    printBlob(await api.pdf(rx.id, 'print'));
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 503) throw e;
    const html = prescriptionHtml(rx, await api.printLayout());
    printFrame((f) => { f.srcdoc = html; });
  }
}

export async function downloadPdf(rx: Prescription) {
  const url = URL.createObjectURL(await api.pdf(rx.id, 'patient'));
  const a = Object.assign(document.createElement('a'), { href: url, download: `prescription-${rx.finalizedAt?.slice(0, 10)}-v${rx.version}.pdf` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
