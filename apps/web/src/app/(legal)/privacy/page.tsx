import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL, CONTACT_PHONE, LEGAL_UPDATED, OPERATOR } from '../legal-meta';

export const metadata: Metadata = {
  title: 'Privacy Policy | Doctor Pages',
  description: 'How Doctor Pages collects, uses and protects personal information of doctors and patients.',
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: {LEGAL_UPDATED}</p>

      <p>
        This policy explains what personal information Doctor Pages, operated by {OPERATOR},
        handles and why. It covers two groups of people: <strong>doctors</strong> who use
        Doctor Pages to run their website, and <strong>patients and visitors</strong> who use
        a doctor&apos;s website built on Doctor Pages.
      </p>

      <h2 id="patients">Patients and website visitors</h2>
      <p>
        When you book an appointment or send a message on a doctor&apos;s website, that doctor
        decides how your information is used for your care; Doctor Pages stores and delivers it
        on the doctor&apos;s behalf.
      </p>
      <ul>
        <li><strong>What we collect:</strong> your name, phone number, optional email, the chamber, date and time you choose, and anything you write in the notes or message box.</li>
        <li><strong>Why:</strong> to pass your request to the doctor and to send you SMS or email updates about it (received, confirmed, rescheduled or cancelled).</li>
        <li><strong>Who sees it:</strong> the doctor and the staff they authorise. Our SMS and email providers receive only what is needed to deliver the message. We do not sell your information or use it for advertising.</li>
        <li><strong>Health information:</strong> please don&apos;t include detailed medical history in the booking notes or contact form. Discuss it with the doctor directly.</li>
        <li><strong>How long:</strong> appointment and message records are kept for as long as the doctor keeps their account, so they can see your visit history, and are deleted when the doctor&apos;s account is closed (see below).</li>
        <li><strong>Analytics:</strong> doctor websites record page views without identifying you. If a doctor has connected Google Analytics, Google&apos;s privacy policy also applies.</li>
        <li><strong>Your choices:</strong> to see, correct or delete information you submitted, contact the doctor, or us at the address below and we will pass your request on and help them act on it.</li>
      </ul>

      <h2 id="doctors">Doctors and their staff</h2>
      <ul>
        <li><strong>Account details:</strong> name, email, phone, password (stored only as a secure hash), BMDC number, specialty and professional details you add.</li>
        <li><strong>Website content:</strong> text, photos and settings you publish. Published content is public.</li>
        <li><strong>Billing:</strong> plan, payment status and the transaction reference from bKash. We never see or store your bKash PIN.</li>
        <li><strong>Security logs:</strong> sign-ins, IP addresses and important actions, kept to protect your account and investigate misuse.</li>
        <li><strong>Emails and SMS from us:</strong> account verification, password resets, appointment alerts and service notices.</li>
      </ul>

      <h2>How we protect information</h2>
      <ul>
        <li>All traffic is encrypted with HTTPS. Passwords are hashed and sign-in sessions can be revoked.</li>
        <li>Each doctor&apos;s data is separated from other accounts, and only that doctor&apos;s account can see their patients&apos; requests.</li>
        <li>Forms are protected against automated abuse with rate limits and a security check.</li>
        <li>Access by our team is limited to what is needed for support and operations.</li>
      </ul>

      <h2>Service providers</h2>
      <p>
        We use a small number of providers to run the service: our hosting provider (Contabo), SMS delivery (Telnet, Bangladesh), email delivery, Cloudflare Turnstile for the
        security check, bKash for payments and, where a doctor adds a map, Google Maps. They
        may only use the information to provide their service to us.
      </p>

      <h2>Deletion</h2>
      <p>
        When a doctor closes their account we unpublish the site immediately and delete the
        account, website content and patient records within 30 days, except where we must keep
        billing records by law. Backups are overwritten within a further 30 days.
      </p>

      <h2>Children</h2>
      <p>
        Appointment requests for a child should be made by a parent or guardian.
      </p>

      <h2>Changes</h2>
      <p>
        We will post updates here and change the date above. Significant changes will be
        announced to doctors by email.
      </p>

      <h2>Contact</h2>
      <p>
        {OPERATOR} · <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> · {CONTACT_PHONE}
        <br />
        See also the <Link href="/terms">Terms of Service</Link> and{' '}
        <Link href="/data-processing">Patient Data Processing terms</Link>.
      </p>
    </>
  );
}
