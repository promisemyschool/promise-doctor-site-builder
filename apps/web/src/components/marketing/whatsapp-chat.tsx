'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';

/** Promise Lab's contact number, in the digits-only form wa.me expects. */
const WHATSAPP_NUMBER = '8801977276758';

const QUICK_QUESTIONS = [
  'I want a website for my practice',
  'How much does it cost?',
  'Can your team set it up for me?',
];

function whatsappUrl(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function WhatsAppIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        d="M17.472 14.382
          c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347
          m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374
          a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898
          a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297
          A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24
          l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893
          a11.821 11.821 0 00-3.48-8.413z"
      />
    </svg>
  );
}

/**
 * Chat window for the marketing pages. WhatsApp refuses to be framed by other
 * sites, so the message is written here and handed to WhatsApp for sending.
 */
export function WhatsAppChat() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [handedOff, setHandedOff] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (handedOff) bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [handedOff]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    window.open(whatsappUrl(message), '_blank', 'noopener,noreferrer');
    setHandedOff(message);
    setDraft('');
  }

  return (
    <div className="wa-chat" onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      {open ? (
        <div id="wa-chat-panel" className="wa-panel" role="dialog" aria-label="WhatsApp chat with Promise Lab">
          <div className="wa-head">
            <span className="wa-avatar">
              <WhatsAppIcon size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Promise Lab</div>
              <div className="text-[12px] opacity-90">Chat with us on WhatsApp</div>
            </div>
            <button type="button" className="wa-close" onClick={close} aria-label="Close chat">
              <X size={20} aria-hidden />
            </button>
          </div>

          <div ref={bodyRef} className="wa-body" aria-live="polite">
            <p className="wa-bubble">Hello! How can we help with your website or online presence?</p>
            {handedOff ? (
              <>
                <p className="wa-bubble wa-bubble-own">{handedOff}</p>
                <p className="wa-bubble">
                  Your message is ready in WhatsApp. Press send there and we will reply in that chat.{' '}
                  <a href={whatsappUrl(handedOff)} target="_blank" rel="noopener noreferrer">
                    WhatsApp did not open?
                  </a>
                </p>
              </>
            ) : (
              <div className="flex flex-col items-end gap-2">
                {QUICK_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    className="wa-quick"
                    onClick={() => {
                      setDraft(question);
                      inputRef.current?.focus();
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form className="wa-form" onSubmit={submit}>
            <textarea
              ref={inputRef}
              rows={2}
              maxLength={1000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Type a message"
              aria-label="Your message"
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Continue in WhatsApp">
              <Send size={18} aria-hidden />
            </button>
          </form>
          <p className="wa-note">Opens WhatsApp to send your message</p>
        </div>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className="wa-launcher"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? 'wa-chat-panel' : undefined}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat on WhatsApp'}
      >
        {open ? <X size={26} aria-hidden /> : <WhatsAppIcon size={30} />}
      </button>
    </div>
  );
}
