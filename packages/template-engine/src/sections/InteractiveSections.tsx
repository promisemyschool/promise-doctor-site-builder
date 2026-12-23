'use client';

import { useEffect, useState } from 'react';
import { appointmentBookingSchema, contactSchema } from '../validators';
import { normalizeLocale, pickText, ui, type SiteLocale } from '../i18n';
import { isSafeEmbedUrl } from '../localize';
import { formatPostDate } from '../display';
import { SectionHeading, SectionShell } from './shared';
import { dayLabel, localDigits, minutesOf, upcomingVisits, type ChamberHours, type Visit } from '../visits';
import {
  CaptchaWidget,
  ConsentCheckbox,
  captchaHeaders,
  resolveBrowserApiUrl,
  turnstileSiteKey,
} from '../security';

export type BookingChamber = {
  id: string;
  name: string;
  openDays?: number[];
  fee?: string | null;
  hours?: ChamberHours[];
  closedDates?: string[];
};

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
  suggestDates = false,
}: {
  data: unknown;
  websiteId?: string;
  apiUrl?: string;
  chambers?: BookingChamber[];
  locale?: SiteLocale | string | null;
  /** Offer the chamber's next open days as one-tap dates. */
  suggestDates?: boolean;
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
  // Template demos show sample times and never contact the API.
  const isDemo = Boolean(websiteId?.startsWith('demo-'));
  const demoHours = isDemo ? JSON.stringify(chambers.find((c) => c.id === chamberId)?.hours ?? []) : '';

  useEffect(() => {
    if (chambers[0]?.id && !chamberId) setChamberId(chambers[0].id);
  }, [chambers, chamberId]);

  useEffect(() => {
    if (demoHours && date) {
      const day = new Date(`${date}T00:00:00Z`).getUTCDay();
      const hours = (JSON.parse(demoHours) as ChamberHours[]).filter((h) => h.day === day);
      const times = hours.flatMap((h) => {
        const from = minutesOf(h.open);
        return Array.from({ length: Math.floor((minutesOf(h.close) - from) / 30) }, (_, i) => {
          const at = from + i * 30;
          return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`;
        });
      });
      setStartTime('');
      setSlots(times);
      setSlotState(times.length ? 'ready' : 'closed');
      return;
    }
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
  }, [websiteId, api, chamberId, date, demoHours]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!websiteId || !api || isDemo) {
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
  const [visits, setVisits] = useState<Visit[]>([]);
  useEffect(() => {
    // After mount only, because it depends on today's date.
    if (!suggestDates || !chamber) return;
    const days = upcomingVisits([chamber], Date.now(), 8);
    setVisits(days.filter((v, i) => days.findIndex((o) => o.date === v.date) === i).slice(0, 4));
  }, [suggestDates, chamber]);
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
        className="ds-form ds-book-form"
      >
        {visits.length ? (
          <div className="ds-dates" role="group" aria-label={copy.openDays}>
            {visits.map((v) => (
              <button key={v.date} type="button" aria-pressed={date === v.date} onClick={() => setDate(v.date)}>
                <small>{dayLabel(v.day, v.inDays, normalizeLocale(locale))}</small>
                <b>{localDigits(Number(v.date.slice(8)), normalizeLocale(locale))}</b>
                <small>
                  {new Date(`${v.date}T06:00:00Z`).toLocaleDateString(normalizeLocale(locale) === 'bn' ? 'bn-BD' : 'en-GB', { month: 'short', timeZone: 'Asia/Dhaka' })}
                </small>
              </button>
            ))}
          </div>
        ) : null}
        {chambers.length > 0 ? (
          <label className="ds-field ds-field-wide">
            <span className="ds-field-label">{pickText(d.chamberLabel, copy.chamber)}</span>
            <select
              value={chamberId}
              onChange={(e) => setChamberId(e.target.value)}
              className="ds-input"
            >
              {chambers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {chamber?.fee ? (
              <span className="ds-field-hint">
                {copy.consultationFee}: {chamber.fee}
              </span>
            ) : null}
          </label>
        ) : null}
        <label className="ds-field">
          <span className="ds-field-label">{pickText(d.nameLabel, copy.fullName)} <span aria-hidden>*</span></span>
          <input
            value={name}
            aria-required
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={(tried && !name) || undefined}
            className="ds-input"
          />
        </label>
        <label className="ds-field">
          <span className="ds-field-label">{pickText(d.phoneLabel, copy.phone)} <span aria-hidden>*</span></span>
          <input
            value={phone}
            type="tel"
            aria-required
            autoComplete="tel"
            placeholder="01XXXXXXXXX"
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={(tried && !phone) || undefined}
            className="ds-input"
          />
        </label>
        <label className="ds-field">
          <span className="ds-field-label">{pickText(d.dateLabel, copy.date)} <span aria-hidden>*</span></span>
          <input
            type="date"
            min={todayInDhaka()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={(tried && !date) || undefined}
            className="ds-input"
          />
          {date ? (
            <span className="ds-field-hint">
              {formatPostDate(`${date}T06:00:00Z`, locale)}
            </span>
          ) : null}
        </label>
        <label className="ds-field">
          <span className="ds-field-label">{pickText(d.timeLabel, copy.time)} <span aria-hidden>*</span></span>
          <select
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={!slots.length}
            aria-describedby="ds-slot-hint"
            aria-invalid={(tried && !startTime) || undefined}
            className="ds-input"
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
        <label className="ds-field ds-field-wide">
          <span className="ds-field-label">{pickText(d.notesLabel, copy.notes)}</span>
          <textarea
            rows={3}
            placeholder={copy.notesHint}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="ds-input"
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
          className="ds-btn"
        >
          {busy ? copy.sending : d.submitLabel}
        </button>
        {status ? (
          <p className="ds-form-status" role="status">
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
      <div className="ds-contact">
        <div className="ds-contact-info">
          <dl className="ds-facts">
            {d.phone ? (
              <div>
                <dt>{copy.phone}</dt>
                <dd>
                  <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`}>{d.phone}</a>
                </dd>
              </div>
            ) : null}
            {d.email ? (
              <div>
                <dt>{copy.email}</dt>
                <dd>
                  <a href={`mailto:${d.email}`}>{d.email}</a>
                </dd>
              </div>
            ) : null}
            {d.address ? (
              <div>
                <dt>{copy.address}</dt>
                <dd>{d.address}</dd>
              </div>
            ) : null}
            {d.hours ? (
              <div>
                <dt>{copy.visitingHours}</dt>
                <dd>{d.hours}</dd>
              </div>
            ) : null}
          </dl>
          {isSafeEmbedUrl(d.mapEmbedUrl) ? (
            <iframe
              className="ds-contact-map"
              title="Clinic map"
              src={d.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : null}
        </div>
          <form onSubmit={onSubmit} className="ds-form ds-contact-form">
            <input aria-label={pickText(d.namePlaceholder, copy.yourName)} placeholder={pickText(d.namePlaceholder, copy.yourName)} value={name} onChange={(e) => setName(e.target.value)} className="ds-input" />
            <input aria-label={pickText(d.emailPlaceholder, copy.email)} placeholder={pickText(d.emailPlaceholder, copy.email)} value={email} onChange={(e) => setEmail(e.target.value)} className="ds-input" />
            <input aria-label={pickText(d.phonePlaceholder, copy.phone)} placeholder={pickText(d.phonePlaceholder, copy.phone)} value={phone} onChange={(e) => setPhone(e.target.value)} className="ds-input" />
            <textarea
              aria-label={pickText(d.messagePlaceholder, copy.message)}
              placeholder={pickText(d.messagePlaceholder, copy.message)}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="ds-input"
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
              className="ds-btn"
            >
              {pickText(d.submitLabel, copy.sendMessage)}
            </button>
            {status ? (
              <p className="ds-form-status" role="status">{status}</p>
            ) : null}
          </form>
      </div>
    </SectionShell>
  );
}
