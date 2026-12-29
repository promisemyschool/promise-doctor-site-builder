'use client';
import { SUMMARY_FIELDS, Session, SummaryField, SummaryKey } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { Alert } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';

const LABEL = Object.fromEntries(SUMMARY_FIELDS) as Record<SummaryKey, string>;
/** These live on the sheet itself: complaints, examination, diagnosis, tests and advice. */
const ON_SHEET: SummaryKey[] = ['chiefComplaint', 'vitals', 'examination', 'assessment', 'plan'];
const BACKGROUND: SummaryKey[] = ['pastHistory', 'medicationHistory', 'allergies', 'familyHistory'];

/** The parts of the case summary that are not printed on the prescription. */
export function SummaryFields({ session, onChange, reload }: { session: Session; onChange: (s: Session) => void; reload: () => void }) {
  const { error, run } = useAction();
  const open = session.status === 'OPEN';
  const filled = (k: SummaryKey) => !!session.summary[k]?.value;
  // Older visits kept everything here, and nothing the doctor wrote may disappear from view.
  const old = ON_SHEET.filter((k) => filled(k) && (session.summary[k]!.source === 'doctor' || !session.prescriptions.length));
  const field = (key: SummaryKey, label = LABEL[key]) => (
    <Field key={key} voice={key === 'pastHistory' ? 'history' : undefined} label={label} field={session.summary[key]} disabled={!open}
      save={async (value, rev, was, seen) => {
        const r = await run(() => api.editSummary(session.id, key, value, rev, was, seen));
        if (r) onChange(r); else reload();
        return !!r;
      }} />
  );
  const known = BACKGROUND.filter(filled);
  const rest = BACKGROUND.filter((k) => !filled(k));
  return (
    <>
      <Alert>{error}</Alert>
      {field('presentIllness', 'History')}
      {known.map((k) => field(k))}
      {old.map((k) => field(k))}
      {open && rest.length > 0 && <details className="more"><summary>＋ {rest.map((k) => ({ pastHistory: 'past history', medicationHistory: 'current medicines', allergies: 'allergies', familyHistory: 'family and lifestyle' })[k as string]).join(', ')}</summary>{rest.map((k) => field(k))}</details>}
    </>
  );
}

function Field({ label, field, disabled, save, voice }: { voice?: string; label: string; field?: SummaryField; disabled: boolean; save: (v: string, rev: number, was?: string, seen?: boolean) => Promise<boolean> }) {
  // While the doctor is typing, incoming updates must not replace the text.
  const [draft, setDraft] = useState<string | null>(null);
  const baseRev = useRef(0);
  const was = useRef('');
  const area = useRef<HTMLTextAreaElement>(null);
  // A short highlight when speech rewrites the field, so the doctor sees where the words went.
  const shown = useRef(field?.value ?? '');
  useEffect(() => {
    const v = field?.value ?? '';
    if (field?.source === 'ai' && v !== shown.current) area.current?.animate([{ boxShadow: '0 0 0 4px var(--brand)' }, { boxShadow: '0 0 0 4px transparent' }], { duration: 1400 });
    shown.current = v;
  }, [field?.value]);
  const [rejected, setRejected] = useState('');
  return (
    <div>
      <h3>{label}</h3>
      <textarea
        ref={area}
        data-voice={voice}
        aria-label={label}
        className={field?.source === 'ai' && field.value && draft === null ? 'filled' : ''}
        title={field?.source === 'ai' && field.value ? 'Heard in the visit. Please check.' : undefined}
        disabled={disabled}
        value={draft ?? field?.value ?? ''}
        onFocus={() => { baseRev.current = field?.rev ?? 0; was.current = field?.value ?? ''; }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={async () => {
          if (draft === null) return;
          if (draft !== (field?.value ?? '')) setRejected((await save(draft, baseRev.current, was.current)) ? '' : draft);
          setDraft(null);
        }}
      />
      {rejected && <div className="note">Not saved. Your text: {rejected}</div>}
      {field?.suggestion && !disabled && <div className="heardnew" aria-live="polite"><b>New:</b> {field.suggestion} <button type="button" className="small" onClick={() => save(`${field.value}\n${field.suggestion}`.trim(), field.rev, field.value, true)}>Add</button> <button type="button" className="ghost small" onClick={() => save(field.value, field.rev, field.value, true)}>Ignore</button></div>}
    </div>
  );
}
