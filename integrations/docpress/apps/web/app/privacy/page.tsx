import type { Metadata } from 'next';
import { CONTACT, OPERATOR } from '../../lib/operator';

export const metadata: Metadata = { title: 'DocPress privacy policy' };

export default function Privacy() {
  return (
    <main className="narrow">
      <div className="card">
        <h1>DocPress privacy policy</h1>
        <p>DocPress is a documentation and prescription tool for registered doctors, run by {OPERATOR}. It does not diagnose or treat. The doctor reviews and is responsible for every summary and prescription.</p>
        <h2>What we collect</h2>
        <ul>
          <li>Doctor account: name, mobile number or email, Google account identifier, qualifications, registration number and chamber details.</li>
          <li>Patient records the doctor enters: name, phone, email, age, gender, weight, allergies, summaries and prescriptions.</li>
          <li>Audio recorded when the doctor presses record, only after confirming the patient agreed, and its transcript. Speech used to fill a single field is not kept.</li>
          <li>If the doctor teaches DocPress their voice: numbers that describe that voice, stored encrypted and used only to mark who is speaking. The training recording is not kept, and patients’ voices are not stored this way. The doctor can remove it at any time.</li>
          <li>Photos of earlier prescriptions the doctor adds are read and then discarded.</li>
          <li>Appointments: name, phone, age, gender, kind of visit and note, and the name and username of assistants who enter them.</li>
          <li>Security logs and anonymous usage events (such as sign-in or consultation started). Usage events never contain patient information.</li>
        </ul>
        <h2>Who processes it</h2>
        <ul>
          <li>By default speech is transcribed on our own server. When the doctor switches to Gemini, Google Gemini turns audio, and photos of earlier prescriptions, into transcripts, summaries and prescription drafts.</li>
          <li>Google Analytics receives the anonymous usage events. Google provides Google sign-in.</li>
          <li>An SMS gateway and an email server deliver sign-in codes.</li>
            <li>When the doctor sends a prescription, it goes through their own email provider or ours, or through WhatsApp (Meta). WhatsApp links to a prescription stop working after 7 days.</li>
        </ul>
        <p>We do not sell data or use it for advertising.</p>
        <h2>Storage and retention</h2>
        <p>Data is sent over encrypted connections. Stored audio is encrypted and deleted automatically after the retention period (30 days by default). Prescription PDFs and copies are stored encrypted on our server. Mail and WhatsApp passwords are stored encrypted. Records are kept until the account is deleted.</p>
        <h2>Your choices</h2>
        <p>You can <a href="/delete-account">delete your account and all its data</a> at any time. Patients should ask their doctor to access or correct their records.</p>
        {CONTACT && <p>Contact: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>}
        <p className="muted">Last updated 24 December 2026</p>
      </div>
    </main>
  );
}
