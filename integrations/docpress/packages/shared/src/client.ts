import type { PrintLayout } from './layout';
import type { Appointment, AppointmentInput, AppointmentStatus, Assistant, BookingPage, Chamber, ChamberInput, Chambers, DayList, DeskMe } from './desk';
import type { Speaker } from './route';
import type { ReadProposal, VoiceStatus, DeliveryInput, DeliverySettings, HistoryItem, SendResult, AuthOptions, AuthResult, Target, Doctor, Medicine, Patient, PatientInput, Prescription, PrescriptionContent, RxTemplate, CatalogState, MedicineInput, OwnItem, OwnItems, Pin, QuickPicks, Session, SessionListItem, Stats, SummaryKey, VoiceProposal } from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const TEST_PAGE = '/me/print/test';

export function createClient(opts: { baseUrl: string; deviceId: string; getToken: () => string | null }) {
  async function request(method: string, path: string, body?: unknown): Promise<Response> {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const headers: Record<string, string> = { 'x-device-id': opts.deviceId };
    const token = opts.getToken();
    if (token) headers.authorization = `Bearer ${token}`;
    if (body && !isForm) headers['content-type'] = 'application/json';
    const res = await fetch(`${opts.baseUrl}${path}`, {
      method, headers, body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    });
    if (!res.ok) {
      const data: any = await res.json().catch(() => ({}));
      const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
      throw new ApiError(res.status, msg || `Request failed (${res.status})`);
    }
    return res;
  }
  const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => (await request(method, path, body)).json().catch(() => ({})) as Promise<T>;
  /** "print" follows the doctor's print setup; "patient" is the complete copy with the doctor's header. */
  const pdfPath = (id: string, copy: 'print' | 'patient') => `/prescriptions/${id}/pdf?copy=${copy}`;
  return {
    recover: (key: string, password: string) => call<{ token: string; doctor: Doctor }>('POST', '/auth/recover', { key, password }),
    recoveryKey: (password: string) => call<{ key: string }>('POST', '/me/recovery-key', { password }),
    register: (b: Partial<Doctor> & { password: string; code?: string }) => call<{ token: string; doctor: Doctor }>('POST', '/auth/register', b),
    login: (email: string, password: string) => call<{ token: string; doctor: Doctor }>('POST', '/auth/login', { email, password }),
    authOptions: () => call<AuthOptions>('GET', '/auth/options'),
    otpRequest: (to: Target) => call<{ ok: true }>('POST', '/auth/otp/request', to),
    otpVerify: (to: Target, code: string) => call<AuthResult>('POST', '/auth/otp/verify', { ...to, code }),
    signup: (b: Record<string, string>) => call<{ token: string; doctor: Doctor }>('POST', '/auth/signup', b),
    googleUrl: (returnTo: string, challenge: string) => `${opts.baseUrl}/auth/google/start?return=${encodeURIComponent(returnTo)}&challenge=${challenge}`,
    googleExchange: (code: string, secret: string) => call<AuthResult>('POST', '/auth/google/exchange', { code, secret }),
    linkRequest: (to: Target) => call<{ ok: true }>('POST', '/me/link/request', to),
    linkVerify: (to: Target, code: string) => call<Doctor>('POST', '/me/link/verify', { ...to, code }),
    deleteAccount: () => call<{ ok: true }>('DELETE', '/me', { confirm: 'DELETE' }),
    me: () => call<Doctor>('GET', '/me'),
    changePassword: (current: string, next: string) => call<{ token: string; doctor: Doctor }>('POST', '/auth/password', { current, next }),
    logoutAll: () => call<{ ok: true }>('POST', '/auth/logout-all'),
    stats: () => call<Stats>('GET', '/sessions/stats'),
    updateMe: (b: Partial<Doctor>) => call<Doctor>('PATCH', '/me', b),
    patients: (q = '') => call<Patient[]>('GET', `/patients?q=${encodeURIComponent(q)}`),
    createPatient: (b: PatientInput) => call<Patient>('POST', '/patients', b),
    updatePatient: (id: string, b: Partial<PatientInput>) => call<Patient>('PATCH', `/patients/${id}`, b),
    history: (id: string) => call<Prescription[]>('GET', `/patients/${id}/history`),
    sessions: () => call<SessionListItem[]>('GET', '/sessions'),
    createSession: (patientId?: string) => call<Session>('POST', '/sessions', { patientId }),
    session: (id: string) => call<Session>('GET', `/sessions/${id}`),
    setPatient: (id: string, patientId: string) => call<Session>('POST', `/sessions/${id}/patient`, { patientId }),
    recording: (id: string, action: 'start' | 'pause' | 'heartbeat' | 'stop' | 'takeover', consent?: boolean) =>
      call<Session>('POST', `/sessions/${id}/recording`, { action, consent }),
    uploadChunk: (id: string, form: FormData) => call<{ ok: true }>('POST', `/sessions/${id}/chunks`, form),
    retryChunks: (id: string) => call<Session>('POST', `/sessions/${id}/retry`),
    /** "was" is the text the edit began from: speech may have added to the field meanwhile. "seen" also puts away the new words shown below it. */
    editSummary: (id: string, key: SummaryKey, value: string, rev: number, was?: string, seen?: boolean) => call<Session>('PATCH', `/sessions/${id}/summary`, { key, value, rev, was, seen }),
    approveSummary: (id: string) => call<Session>('POST', `/sessions/${id}/summary/approve`),
    closeSession: (id: string, status: 'CLOSED' | 'CANCELLED') => call<Session>('POST', `/sessions/${id}/close`, { status }),
    createPrescription: (sessionId: string) => call<Prescription>('POST', `/sessions/${sessionId}/prescriptions`),
    savePrescription: (id: string, content: PrescriptionContent, revision: number) => call<Prescription>('PATCH', `/prescriptions/${id}`, { content, revision }),
    finalize: (id: string, revision: number) => call<Prescription>('POST', `/prescriptions/${id}/finalize`, { revision }),
    prescriptions: (q = '', after = '') => call<HistoryItem[]>('GET', `/prescriptions?q=${encodeURIComponent(q)}&after=${after}`),
    pdfPath,
    pdf: async (id: string, copy: 'print' | 'patient') => (await request('GET', pdfPath(id, copy))).blob(),
    testPage: async () => (await request('GET', TEST_PAGE)).blob(),
    send: (id: string, channel: 'email' | 'whatsapp', to: string) => call<SendResult>('POST', `/prescriptions/${id}/send`, { channel, to }),
    printLayout: () => call<PrintLayout>('GET', '/me/print'),
    savePrintLayout: (b: PrintLayout) => call<PrintLayout>('PUT', '/me/print', b),
    delivery: () => call<DeliverySettings>('GET', '/me/delivery'),
    saveDelivery: (b: DeliveryInput) => call<DeliverySettings>('PUT', '/me/delivery', b),
    checkDelivery: (channel: 'email' | 'whatsapp') => call<{ ok: true }>('POST', '/me/delivery/check', { channel }),
    voice: (id: string, form: FormData) => call<VoiceProposal>('POST', `/prescriptions/${id}/voice`, form),
    dictate: (form: FormData) => call<{ text: string }>('POST', '/dictate', form),
    quick: () => call<QuickPicks>('GET', '/quick'),
    pin: (b: Pin) => call<QuickPicks>('POST', '/quick/pin', b),
    ownItems: (q = '') => call<OwnItems>('GET', `/items?q=${encodeURIComponent(q)}`),
    addItem: (kind: 'test' | 'advice', text: string) => call<OwnItem>('POST', '/items', { kind, text }),
    editItem: (id: string, text: string) => call<OwnItem>('PATCH', `/items/${id}`, { text }),
    deleteItem: (id: string) => call<{ ok: true }>('DELETE', `/items/${id}`),
    addMedicine: (b: MedicineInput) => call<Medicine>('POST', '/medicines', b),
    editMedicine: (id: string, b: MedicineInput) => call<Medicine>('PATCH', `/medicines/${id}`, b),
    deleteMedicine: (id: string) => call<{ ok: true }>('DELETE', `/medicines/${id}`),
    catalog: () => call<CatalogState>('GET', '/catalog'),
    templates: () => call<RxTemplate[]>('GET', '/templates'),
    saveTemplate: (name: string, content: PrescriptionContent) => call<RxTemplate>('POST', '/templates', { name, content }),
    deleteTemplate: (id: string) => call<{ ok: true }>('DELETE', `/templates/${id}`),
    voiceStatus: () => call<VoiceStatus>('GET', '/me/voice'),
    addVoice: (form: FormData) => call<VoiceStatus>('POST', '/me/voice', form),
    deleteVoice: () => call<VoiceStatus>('DELETE', '/me/voice'),
    setSpeaker: (id: string, chunkId: string, line: number, was: string, speaker: Speaker) => call<Session>('PATCH', `/sessions/${id}/chunks/${chunkId}`, { line, was, speaker }),
    readPrescription: (id: string, form: FormData) => call<ReadProposal>('POST', `/sessions/${id}/read`, form),
    assistantLogin: (mobile: string, password: string) => call<{ token: string }>('POST', '/auth/assistant', { mobile, password }),
    assistantForgot: (mobile: string) => call<{ ok: true }>('POST', '/auth/assistant/forgot', { mobile }),
    assistantReset: (b: { mobile: string; code: string; password: string }) => call<{ token: string }>('POST', '/auth/assistant/reset', b),
    deskMe: () => call<DeskMe>('GET', '/desk/me'),
    /** Without a chamber: the one the doctor is working in, or the assistant's first. */
    appointments: (day: string, chamberId = '') => call<DayList>('GET', `/desk/appointments?day=${day}&chamber=${chamberId}`),
    bookings: (when: 'upcoming' | 'past', chamberId: string, q = '', page = 0) => call<BookingPage>('GET', `/desk/bookings?when=${when}&chamber=${chamberId}&q=${encodeURIComponent(q)}&page=${page}`),
    knownCaller: (phone: string) => call<AppointmentInput[]>('GET', `/desk/callers?phone=${encodeURIComponent(phone)}`),
    book: (b: AppointmentInput & { day: string; chamberId?: string; extra?: boolean }) => call<Appointment>('POST', '/desk/appointments', b),
    editAppointment: (id: string, b: Partial<AppointmentInput> & { status?: AppointmentStatus }) => call<Appointment>('PATCH', `/desk/appointments/${id}`, b),
    startAppointment: (id: string) => call<{ sessionId: string }>('POST', `/appointments/${id}/start`),
    chambers: () => call<Chambers>('GET', '/chambers'),
    chooseChamber: (id: string) => call<Chambers>('POST', `/chambers/${id}/choose`),
    addChamber: (b: ChamberInput) => call<Chamber>('POST', '/chambers', b),
    editChamber: (id: string, b: Partial<ChamberInput>) => call<Chamber>('PATCH', `/chambers/${id}`, b),
    deleteChamber: (id: string) => call<Chambers>('DELETE', `/chambers/${id}`),
    setSessionChamber: (id: string, chamberId: string) => call<Session>('POST', `/sessions/${id}/chamber`, { chamberId }),
    assistants: () => call<Assistant[]>('GET', '/assistants'),
    addAssistant: (b: { mobile: string; password: string; chamberIds: string[] }) => call<Assistant>('POST', '/assistants', b),
    editAssistant: (id: string, b: { password?: string; active?: boolean; chamberIds?: string[] }) => call<Assistant>('PATCH', `/assistants/${id}`, b),
    deleteAssistant: (id: string) => call<{ ok: true }>('DELETE', `/assistants/${id}`),
    medicines: (q: string) => call<Medicine[]>('GET', `/medicines?q=${encodeURIComponent(q)}`),
    importMedicines: (csv: string) => call<{ added: number; skipped: number }>('POST', '/medicines/import', { csv }),
  };
}
export type Client = ReturnType<typeof createClient>;
