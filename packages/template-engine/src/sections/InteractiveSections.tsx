'use client';

import { useEffect, useState } from 'react';
import { appointmentBookingSchema, contactSchema } from '../validators';
import { normalizeLocale, pickText, ui, type SiteLocale } from '../i18n';
import { isSafeEmbedUrl } from '../localize';
import { formatPostDate } from '../display';
import { SectionHeading, SectionShell } from './shared';
import {
  CaptchaWidget,
  ConsentCheckbox,
  captchaHeaders,
  resolveBrowserApiUrl,
  turnstileSiteKey,
} from '../security';

export type BookingChamber = { id: string; name: string; openDays?: number[]; fee?: string | null };

type SlotState = 'idle' | 'loading' | 'ready' | 'closed' | 'full' | 'past' | 'error';

/** Today's date (YYYY-MM-DD) in Bangladesh, for the date picker's minimum. */
function todayInDhaka(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
}

export function AppointmentBookingSection({
  data,
  websiteId,
  apiUrl,
  chambers = [],
  locale,
}: {
  data: unknown;
  websiteId?: string;
  apiUrl?: string;
  chambers?: BookingChamber[];
  locale?: SiteLocale | string | null;
}) {
  const d = appointmentBookingSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  const [chamberId, setChamberId] = useState(chambers[0]?.id || '');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<string[]>([]);
  const [slotState, setSlotState] = useState<SlotState>('idle');
  const [startTime, setStartTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const api = resolveBrowserApiUrl(apiUrl);

  useEffect(() => {
    if (chambers[0]?.id && !chamberId) setChamberId(chambers[0].id);
  }, [chambers, chamberId]);

  useEffect(() => {
    if (!websiteId || !api || !chamberId || !date) {
      setSlots([]);
      setSlotState('idle');
      return;
    }
    let cancelled = false;
    setSlots([]);
    setStartTime('');
    setSlotState('loading');
    fetch(
      `${api}/public/sites/${websiteId}/slots?chamberId=${encodeURIComponent(chamberId)}&date=${encodeURIComponent(date)}`,
    )
      .then((r) => {
        if (!r.ok) throw new Error(`slots ${r.status}`);
        return r.json();
      })
      .then((body) => {
        if (cancelled) return;
        const list: string[] = Array.isArray(body.slots) ? body.slots : [];
        setSlots(list);
        const reason = body.reason;
        setSlotState(
          list.length
            ? 'ready'
            : reason === 'closed' || reason === 'past'
              ? reason
              : 'full',
        );
      })
      .catch(() => {
        if (!cancelled) setSlotState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [websiteId, api, chamberId, date]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!websiteId || !api) {
      setStatus(copy.bookingUnavailable);
      return;
    }
    if (!chamberId || !date || !startTime || !name || !phone) {
      setTried(true);
      setStatus(copy.bookingIncomplete);
      return;
    }
    if (!consent) {
      setStatus(copy.consentRequired);
      return;
    }
    if (turnstileSiteKey() && !captcha) {
      setStatus(copy.captchaRequired);
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`${api}/public/sites/${websiteId}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...captchaHeaders(captcha) },
        body: JSON.stringify({
          chamberId,
          patientName: name,
          patientPhone: phone,
          scheduledDate: date,
          startTime,
          notes: notes || undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(body.message)
            ? body.message.join(', ')
            : body.message || 'Could not book appointment',
        );
      }
      setStatus(d.successMessage);
      setTried(false);
      setName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setBusy(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  const chamber = chambers.find((c) => c.id === chamberId);
  const openDays = chamber?.openDays ?? [];
  const week = [6, 0, 1, 2, 3, 4, 5]; // Bangladesh week starts on Saturday
  const openDaysText = openDays.length
    ? `${copy.openDays}: ${[...new Set(openDays)]
        .sort((a, b) => week.indexOf(a) - week.indexOf(b))
        .map((d) => copy.weekdays[d])
        .join(', ')}`
    : '';
  const slotProblem =
    slotState === 'closed'
      ? copy.slotsClosed
      : slotState === 'full'
        ? copy.slotsFull
        : slotState === 'past'
          ? copy.slotsPast
          : slotState === 'error'
            ? copy.slotsError
            : '';
  const slotHint = [slotProblem, openDaysText].filter(Boolean).join(' ');

  return (
    <SectionShell id="appointment" tone="surface">
      <SectionHeading title={d.title} description={d.description} />
      <form
        onSubmit={onSubmit}
        style={{
          display: 'grid',
          gap: '0.85rem',
          maxWidth: '32rem',
          padding: '1.5rem',
          borderRadius: 'var(--ds-radius)',
          background: 'color-mix(in srgb, var(--ds-primary) 5%, #fff)',
          border:
            '1px solid color-mix(in srgb, var(--ds-primary) 14%, transparent)',
        }}
      >
        {chambers.length > 0 ? (
          <label style={{ display: 'grid', gap: '0.35rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.chamberLabel, copy.chamber)}</span>
            <select
              value={chamberId}
              onChange={(e) => setChamberId(e.target.value)}
              style={{
                height: '42px',
                borderRadius: '10px',
                border: '1px solid #dbe3ea',
                padding: '0 0.8rem',
                font: 'inherit',
              }}
            >
              {chambers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {chamber?.fee ? (
              <span style={{ fontSize: '0.82rem', color: 'var(--ds-muted)' }}>
                {copy.consultationFee}: {chamber.fee}
              </span>
            ) : null}
          </label>
        ) : null}
        <label style={{ display: 'grid', gap: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.nameLabel, copy.fullName)} <span aria-hidden>*</span></span>
          <input
            value={name}
            aria-required
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={(tried && !name) || undefined}
            style={tried && !name ? invalidStyle : inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.phoneLabel, copy.phone)} <span aria-hidden>*</span></span>
          <input
            value={phone}
            type="tel"
            aria-required
            autoComplete="tel"
            placeholder="01XXXXXXXXX"
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={(tried && !phone) || undefined}
            style={tried && !phone ? invalidStyle : inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.dateLabel, copy.date)} <span aria-hidden>*</span></span>
          <input
            type="date"
            min={todayInDhaka()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={(tried && !date) || undefined}
            style={tried && !date ? invalidStyle : inputStyle}
          />
          {date ? (
            <span style={{ fontSize: '0.82rem', color: 'var(--ds-muted)' }}>
              {formatPostDate(`${date}T06:00:00Z`, locale)}
            </span>
          ) : null}
        </label>
        <label style={{ display: 'grid', gap: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.timeLabel, copy.time)} <span aria-hidden>*</span></span>
          <select
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={!slots.length}
            aria-describedby="ds-slot-hint"
            aria-invalid={(tried && !startTime) || undefined}
            style={{ ...(tried && !startTime ? invalidStyle : inputStyle), padding: '0 0.8rem' }}
          >
            <option value="">
              {slotState === 'ready'
                ? copy.chooseSlot
                : slotState === 'loading'
                  ? copy.loadingSlots
                  : slotState === 'idle'
                    ? copy.selectDateFirst
                    : copy.noSlots}
            </option>
            {slots.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {slotHint ? (
            <span
              id="ds-slot-hint"
              role="status"
              style={{
                fontSize: '0.82rem',
                color: slotState === 'ready' || slotState === 'idle' ? 'var(--ds-muted)' : '#b45309',
              }}
            >
              {slotHint}
            </span>
          ) : null}
        </label>
        <label style={{ display: 'grid', gap: '0.35rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{pickText(d.notesLabel, copy.notes)}</span>
          <textarea
            rows={3}
            placeholder={copy.notesHint}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{
              borderRadius: '10px',
              border: '1px solid #dbe3ea',
              padding: '0.7rem 0.8rem',
              font: 'inherit',
            }}
          />
        </label>
        <ConsentCheckbox
          checked={consent}
          onChange={setConsent}
          label={pickText(d.consentLabel, copy.consentLabel)}
          linkText={pickText(d.privacyLinkText, copy.privacyNotice)}
        />
        <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
        <button
          type="submit"
          disabled={busy}
          style={{
            marginTop: '0.35rem',
            height: '44px',
            border: 'none',
            borderRadius: '999px',
            background: 'var(--ds-primary)',
            color: '#fff',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {busy ? copy.sending : d.submitLabel}
        </button>
        {status ? (
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ds-muted)' }}>
            {status}
          </p>
        ) : null}
      </form>
    </SectionShell>
  );
}

export function ContactSection({
  data,
  websiteId,
  apiUrl,
  locale,
}: {
  data: unknown;
  websiteId?: string;
  apiUrl?: string;
  locale?: SiteLocale | string | null;
}) {
  const d = contactSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [website, setWebsite] = useState(''); // honeypot
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const api = resolveBrowserApiUrl(apiUrl);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!websiteId || !api) {
      setStatus(copy.contactUnavailable);
      return;
    }
    if (website) return; // bot filled the hidden field
    if (!consent) {
      setStatus(copy.consentRequired);
      return;
    }
    if (turnstileSiteKey() && !captcha) {
      setStatus(copy.captchaRequired);
      return;
    }
    try {
      const res = await fetch(`${api}/public/sites/${websiteId}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...captchaHeaders(captcha) },
        body: JSON.stringify({ name, email: email || undefined, phone: phone || undefined, message }),
      });
      if (!res.ok) throw new Error(copy.contactFailed);
      setStatus(pickText(d.successMessage, copy.contactThanks));
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setStatus(copy.contactError);
    } finally {
      setCaptchaReset((n) => n + 1);
    }
  }

  return (
    <SectionShell id="contact">
      <SectionHeading title={d.title} />
      <div
        style={{
          display: 'grid',
          gap: '1.5rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        }}
      >
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {d.phone ? (
            <p style={{ margin: 0 }}>
              <strong>{copy.phone}:</strong> {d.phone}
            </p>
          ) : null}
          {d.email ? (
            <p style={{ margin: 0 }}>
              <strong>{copy.email}:</strong> {d.email}
            </p>
          ) : null}
          {d.address ? (
            <p style={{ margin: 0 }}>
              <strong>{copy.address}:</strong> {d.address}
            </p>
          ) : null}
          {d.hours ? (
            <p style={{ margin: 0, color: 'var(--ds-muted)' }}>{d.hours}</p>
          ) : null}
          <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.6rem', marginTop: '0.5rem' }}>
            <input aria-label={pickText(d.namePlaceholder, copy.yourName)} placeholder={pickText(d.namePlaceholder, copy.yourName)} value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
            <input aria-label={pickText(d.emailPlaceholder, copy.email)} placeholder={pickText(d.emailPlaceholder, copy.email)} value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
            <input aria-label={pickText(d.phonePlaceholder, copy.phone)} placeholder={pickText(d.phonePlaceholder, copy.phone)} value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
            <textarea
              aria-label={pickText(d.messagePlaceholder, copy.message)}
              placeholder={pickText(d.messagePlaceholder, copy.message)}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              style={{
                borderRadius: '10px',
                border: '1px solid #dbe3ea',
                padding: '0.7rem 0.8rem',
                font: 'inherit',
              }}
            />
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }}
            />
            <ConsentCheckbox
              checked={consent}
              onChange={setConsent}
              label={pickText(d.consentLabel, copy.consentLabel)}
              linkText={pickText(d.privacyLinkText, copy.privacyNotice)}
            />
            <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
            <button
              type="submit"
              style={{
                height: '42px',
                border: 'none',
                borderRadius: '999px',
                background: 'var(--ds-primary)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {pickText(d.submitLabel, copy.sendMessage)}
            </button>
            {status ? (
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ds-muted)' }}>{status}</p>
            ) : null}
          </form>
        </div>
        {isSafeEmbedUrl(d.mapEmbedUrl) ? (
          <iframe
            title="Clinic map"
            src={d.mapEmbedUrl}
            style={{
              width: '100%',
              minHeight: '240px',
              border: 0,
              borderRadius: 'var(--ds-radius)',
            }}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : null}
      </div>
    </SectionShell>
  );
}

const inputStyle: React.CSSProperties = {
  height: '42px',
  borderRadius: '10px',
  border: '1px solid #dbe3ea',
  padding: '0 0.8rem',
  font: 'inherit',
};

const invalidStyle: React.CSSProperties = { ...inputStyle, border: '1px solid #dc2626' };
