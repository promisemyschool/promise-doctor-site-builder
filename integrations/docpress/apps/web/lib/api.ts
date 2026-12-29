'use client';
import { createClient, tokenRole } from '@docpress/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export interface SafetyStatus { folder: string; here: boolean; sameDrive: boolean; last: { at: string; size: number } | null; recoverySaved: boolean }
interface Desktop { api: string; about(): Promise<{ version: string; records: string }>; browserLicences(): Promise<void>; status(): Promise<SafetyStatus>; recoverySaved(): Promise<SafetyStatus>; chooseFolder(): Promise<SafetyStatus>; backup(): Promise<SafetyStatus>; restore(key: string): Promise<null> }
/** The desktop app picks its address when it starts, so it cannot be fixed at build time. */
export const desktop = typeof window === 'undefined' ? undefined : (window as { docpress?: Desktop }).docpress;
export const inDesktop = !!desktop;
export const crmOrigin = process.env.NEXT_PUBLIC_CRM_ORIGIN || '';
export const API = desktop?.api || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const store = (k: string) => (typeof window === 'undefined' ? null : sessionStorage.getItem(k));

export function deviceId() {
  if (typeof window === 'undefined') return 'server';
  let id = store('device');
  // Per tab, so two tabs never both think they own the microphone.
  if (!id) sessionStorage.setItem('device', (id = `web-${crypto.randomUUID()}`));
  return id;
}
export const token = () => store('token');
export const setToken = (t: string | null) => (t ? sessionStorage.setItem('token', t) : sessionStorage.removeItem('token'));
export const isAssistant = () => tokenRole(token()) === 'assistant';
export const api = createClient({ baseUrl: API, get deviceId() { return deviceId(); }, getToken: token });

/** Calls onChange when the server says something changed, and again after every reconnect. */
export function useLive(onChange: (sessionId?: string) => void, onDesk?: () => void) {
  const cb = useRef(onChange);
  cb.current = onChange;
  const desk = useRef(onDesk);
  desk.current = onDesk;
  const [online, setOnline] = useState(false);
  useEffect(() => {
    const socket = io(API, { auth: (next) => next({ token: token() }), transports: ['websocket'] });
    socket.on('connect', () => { setOnline(true); cb.current(); desk.current?.(); });
    socket.on('desk.changed', () => desk.current?.());
    socket.on('disconnect', () => setOnline(false));
    socket.on('session.changed', (e: { sessionId: string }) => cb.current(e.sessionId));
    return () => { socket.close(); };
  }, []);
  return online;
}

export function useAction() {
  const [error, setError] = useState('');
  const run = useCallback(async <T,>(job: () => Promise<T>): Promise<T | undefined> => {
    setError('');
    try {
      return await job();
    } catch (e: any) {
      // Only an ended session goes back to the start; a refused sign-in has to say why.
      if (e?.status === 401 && token()) { setToken(null); location.href = crmOrigin ? '/crm' : '/'; }
      setError(e?.message === 'Failed to fetch' ? 'Cannot reach the server. Check your connection.' : e?.message || 'Something went wrong');
    }
  }, []);
  return { error, run, setError };
}
