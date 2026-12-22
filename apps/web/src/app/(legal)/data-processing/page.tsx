import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL, LEGAL_UPDATED, OPERATOR } from '../legal-meta';

export const metadata: Metadata = {
  title: 'Patient Data Processing Terms | Doctor Pages',
  description: 'How Doctor Pages and doctors share responsibility for patient information.',
};

export default function DataProcessingPage() {
  return (
    <>
      <h1>Patient Data Processing Terms</h1>
      <p className="text-sm text-slate-500">Last updated: {LEGAL_UPDATED}</p>

      <p>
        These terms form part of the <Link href="/terms">Terms of Service</Link>. They set out
        how patient information collected through a doctor&apos;s Doctor Pages website is
        handled, and who is responsible for what.
      </p>

      <h2>1. Roles</h2>
      <ul>
        <li>The <strong>doctor</strong> decides why and how patient information is used, and is responsible to patients for it, including medical confidentiality.</li>
        <li><strong>{OPERATOR}</strong>, as operator of Doctor Pages, stores and delivers that information only to provide the service to the doctor.</li>
      </ul>

      <h2>2. What the doctor agrees to</h2>
      <ul>
        <li>Use patient information only to respond to the patient and provide care.</li>
        <li>Keep your login secret, give staff access only when needed, and remove it when they leave.</li>
        <li>Not export patient lists for marketing, or share them with third parties, without the patient&apos;s consent.</li>
        <li>Not ask patients to submit detailed medical records through the public contact or booking forms.</li>
        <li>Respond to patients who ask to see, correct or delete their information.</li>
      </ul>

      <h2>3. What Doctor Pages agrees to</h2>
      <ul>
        <li>Use patient information only to run the doctor&apos;s website, booking and notifications, and never for advertising or sale.</li>
        <li>Keep each doctor&apos;s data separate, encrypt it in transit, restrict staff access, and keep logs of access to accounts.</li>
        <li>Use only service providers that need the data to deliver the service (hosting, SMS, email, security checks) and require them to protect it.</li>
        <li>Tell the affected doctor without undue delay, and in any case within 72 hours of confirming it, if patient information is lost or accessed without permission, and help them inform patients where needed.</li>
        <li>Help the doctor answer patient requests about their information.</li>
        <li>Delete patient information within 30 days after the doctor&apos;s account is closed, unless the doctor first asks for an export.</li>
      </ul>

      <h2>4. Retention</h2>
      <p>
        Appointment and message records stay available to the doctor while their account is
        active. A doctor can ask us to delete specific records at any time.
      </p>

      <h2>5. Contact</h2>
      <p>
        Questions or incident reports: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}
