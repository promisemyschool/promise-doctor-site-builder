import { PrintLayout, defaultLayout } from './layout';
import { Prescription, emptyContent, emptyMedication } from './types';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const block = (title: string, text: string) => (text.trim() ? `<h4>${title}</h4><p>${esc(text).replace(/\n/g, '<br>')}</p>` : '');
/** Chambers are in Bangladesh, wherever the page is rendered. */
export const rxDate = (at?: string | number | null) => new Date(at ?? Date.now()).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' });

/**
 * The prescription as a printable page. Rendered by a browser engine so Bangla shaping is correct.
 * Without a layout it is the complete A4 copy that patients receive.
 */
export function prescriptionHtml(rx: Prescription, l: PrintLayout = defaultLayout(), outlines = false): string {
  const c = rx.content;
  const d = rx.snapshot?.doctor;
  const p = rx.snapshot?.patient;
  const s = l.show;
  const pad = l.mode === 'pad';
  const column = l.tests === 'column';
  const bodyTop = column ? Math.min(l.testsTop, l.rxTop) : l.rxTop;
  const meds = c.medications
    .map((m) => `<li><b>${esc(m.brand)}</b> ${esc(m.strength)} ${esc(m.form)}${m.generic ? ` <i>(${esc(m.generic)})</i>` : ''}<br>${[m.dose, m.frequency, m.instructions, m.duration].filter(Boolean).map(esc).join(' · ')}</li>`)
    .join('');
  const patient = [
    s.name && p?.name && `<b>${esc(p.name)}</b>`,
    s.age && p?.age != null && `Age: ${esc(p.age)}`,
    s.gender && p?.gender && esc(p.gender),
    s.weight && p?.weightKg && `${esc(p.weightKg)} kg`,
    s.phone && p?.phone && esc(p.phone),
    s.date && `Date: ${rxDate(rx.finalizedAt)}`,
  ].filter(Boolean).join(' · ') + (s.allergies && p?.allergies ? `<br><b>Allergies:</b> ${esc(p.allergies)}` : '');
  const tests = (s.chiefComplaints ? block('C/C', c.chiefComplaints) : '') + (s.examination ? block('O/E', c.examination) : '')
    + (s.diagnosis ? block('Diagnosis', c.diagnosis) : '') + block('Tests', c.investigations);
  const footer = (s.signature ? '<div class="sign">____________________<br>Signature</div>' : '') + (s.reference ? `Ref: ${esc(rx.verifyCode)} · Version ${rx.version}` : '');
  const footerHtml = footer && `<footer>${footer}</footer>`;
  const area = (kind: 'tests' | 'rx', html: string) =>
    `<section class="${kind}" style="margin-left:${gap[kind]}mm;width:${l[`${kind}Width`]}mm;${pad ? `padding-top:${l[`${kind}Top`] - bodyTop}mm` : ''}">${html}</section>`;
  // Areas sit side by side, so the second one is measured from the end of the first.
  const testsFirst = l.testsLeft < l.rxLeft;
  const gap = !column ? { tests: 0, rx: l.rxLeft }
    : testsFirst ? { tests: l.testsLeft, rx: l.rxLeft - l.testsLeft - l.testsWidth }
      : { rx: l.rxLeft, tests: l.testsLeft - l.rxLeft - l.rxWidth };
  const rxHtml = `<div class="rx-sign">℞</div><ol>${meds}</ol>${column ? '' : tests}${block('Advice', c.advice)}${block('Follow-up', c.followUp)}${pad ? footerHtml : ''}`;
  const areas = [area('rx', rxHtml)];
  if (column) areas[testsFirst ? 'unshift' : 'push'](area('tests', tests));
  // Side margins stay 0: every left position is measured from the edge of the paper.
  const page = pad
    ? `@page{size:${l.width}mm ${l.height}mm;margin:${l.nextTop}mm 0 ${l.bottom}mm}@page:first{margin-top:0}`
    : `@page{size:${l.width}mm ${l.height}mm;margin:14mm 0;@bottom-center{content:"Page " counter(page) " of " counter(pages);font-size:9px;color:#555}}`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Prescription</title><style>
${page}
*{box-sizing:border-box}html,body{margin:0;padding:0}body{font-family:'Noto Sans Bengali','Kalpurush',system-ui,'Noto Sans',sans-serif;color:#111;font-size:${l.fontSize}px;line-height:1.4;overflow-wrap:anywhere}
header{margin:0 14mm;border-bottom:2px solid #0f766e;padding-bottom:8px;display:flex;justify-content:space-between;gap:16px;break-inside:avoid}
h2,.rx-sign{margin:0;color:#0f766e;font-size:1.5em;font-weight:700}h4{margin:12px 0 2px;break-after:avoid}h4:first-child{margin-top:0}p{margin:0;orphans:2;widows:2}
.pt{${pad ? `padding:${l.patientTop}mm 14mm 0 ${l.patientLeft}mm;min-height:${bodyTop}mm` : 'margin:0 14mm 10px;border-bottom:1px solid #ccc;padding:8px 0'}}
main{display:flex;align-items:${pad ? 'flex-start' : 'stretch'};${pad ? '' : `min-height:${Math.max(0, l.height - 125)}mm`}}section{flex:none}
${pad ? '.rx-sign{color:#111}' : column ? `.tests{border-${testsFirst ? 'right' : 'left'}:1px solid #ccc;padding-${testsFirst ? 'right' : 'left'}:3mm}` : ''}
ol{padding-left:18px;margin:6px 0}li{margin-bottom:9px;break-inside:avoid}
footer{margin:12mm ${pad ? 0 : 14}mm 0;${pad ? 'break-before:avoid;' : ''}font-size:11px;color:#555;break-inside:avoid}.sign{text-align:right}.draft{margin:0 14mm;color:#b91c1c;font-weight:700}
${outlines ? 'section{outline:1px dashed #0f766e}.pt{border-bottom:1px dashed #b45309}' : ''}</style></head><body>
${rx.status !== 'FINALIZED' ? `<p class="draft"${pad ? ' style="position:absolute"' : ''}>DRAFT. Not a valid prescription.</p>` : ''}
${pad ? '' : `<header><div><h2>${esc(d?.name)}</h2><div>${esc(d?.qualifications)}</div><div>${esc(d?.specialty)}</div><div>${d?.bmdc ? `BMDC Reg. ${esc(d.bmdc)}` : ''}</div></div>
<div style="text-align:right"><b>${esc(d?.chamberName)}</b><div>${esc(d?.chamberAddress)}</div><div>${esc(d?.phone)}</div></div></header>`}
${pad || patient ? `<div class="pt">${patient}</div>` : ''}
<main>${areas.join('')}</main>
${pad ? '' : footerHtml}</body></html>`;
}

/** Invented content, long enough to reach a second page, for lining up a printer with a pad. */
export function samplePrescription(doctor?: Partial<NonNullable<Prescription['snapshot']>['doctor']>): Prescription {
  const medications = Array.from({ length: 20 }, (_, i) => ({ ...emptyMedication(), brand: `Test medicine ${i + 1}`, strength: '500 mg', form: 'Tablet', dose: '1+0+1', frequency: 'খাবার পরে', duration: '7 days' }));
  return {
    id: 'sample', sessionId: 'sample', status: 'FINALIZED', version: 1, revision: 1, verifyCode: 'TEST-PAGE', finalizedAt: new Date().toISOString(),
    content: { ...emptyContent(), chiefComplaints: 'জ্বর, কাশি', examination: 'BP 120/80', diagnosis: 'Test page only', investigations: 'CBC\nCXR P/A view\nUrine R/E', medications, advice: 'প্রচুর পানি পান করুন', followUp: '7 days' },
    snapshot: { doctor: { name: 'Doctor', ...doctor } as NonNullable<Prescription['snapshot']>['doctor'], patient: { id: 'sample', name: 'TEST PATIENT', phone: '01700000000', email: '', age: 30, gender: 'F', weightKg: 60, allergies: 'None known', conditions: '', medications: '' } },
  };
}
