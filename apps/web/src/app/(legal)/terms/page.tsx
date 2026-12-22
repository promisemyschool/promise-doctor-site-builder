import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL, LEGAL_UPDATED, OPERATOR } from '../legal-meta';

export const metadata: Metadata = {
  title: 'Terms of Service | Doctor Pages',
  description: 'The terms that apply when you use Doctor Pages.',
};

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="text-sm text-slate-500">Last updated: {LEGAL_UPDATED}</p>

      <p>
        Doctor Pages (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is operated by {OPERATOR} in
        Bangladesh. It lets registered medical practitioners (&ldquo;doctors&rdquo;, &ldquo;you&rdquo;)
        create and publish websites, take appointment requests and receive messages from
        patients. By creating an account you agree to these terms, the{' '}
        <Link href="/privacy">Privacy Policy</Link> and the{' '}
        <Link href="/data-processing">Patient Data Processing terms</Link>.
      </p>

      <h2>1. Who can use Doctor Pages</h2>
      <ul>
        <li>You must be a medical or dental practitioner registered with the Bangladesh Medical and Dental Council (BMDC), or a person authorised by one to manage their website.</li>
        <li>The registration details you give us (name, BMDC number, qualifications) must be true. We may ask for proof and may suspend accounts we cannot verify.</li>
        <li>You are responsible for keeping your password secret and for everything done with your account.</li>
      </ul>

      <h2>2. Your content</h2>
      <ul>
        <li>You own the text, photos and other material you publish. You give us permission to host, copy and display it so we can run your website.</li>
        <li>Your content must be accurate and lawful. In particular, it must not make false or misleading claims about cures or results, impersonate another doctor or institution, display qualifications you do not hold, or use photos or patient testimonials without consent.</li>
        <li>You are professionally responsible for the medical information on your site and for the care you give. Doctor Pages does not give medical advice and does not review your content for clinical accuracy.</li>
        <li>We may remove content or suspend a site that breaks these terms or the law, or after a valid complaint. Where reasonable, we will tell you first.</li>
      </ul>

      <h2>3. Appointments and patient messages</h2>
      <p>
        Appointment requests and messages are passed from patients to you. Doctor Pages is not
        a party to the doctor–patient relationship and does not guarantee that a patient will
        attend, or that you will respond. You must handle patient information as described in
        the <Link href="/data-processing">Patient Data Processing terms</Link>.
      </p>

      <h2>4. Plans and payment</h2>
      <ul>
        <li>Services are paid in advance through bKash or another method we offer; monthly services are paid one month at a time. Prices are shown in Bangladeshi Taka on the services and billing page.</li>
        <li>If a payment fails or a plan expires, your site may move to the Free plan&apos;s limits.</li>
        <li>Payments are non-refundable except where the law requires otherwise or we decide to refund at our discretion.</li>
      </ul>

      <h2>5. Domains</h2>
      <p>
        You may connect a domain you own. You are responsible for renewing it with your
        registrar. We issue HTTPS certificates for connected domains automatically but are not
        responsible for outages caused by changes to your DNS.
      </p>

      <h2>6. Acceptable use</h2>
      <ul>
        <li>Do not attempt to break, overload or probe the service, access other users&apos; data, or use it to send spam.</li>
        <li>Do not upload malware or content that infringes someone else&apos;s rights.</li>
      </ul>

      <h2>7. Availability and liability</h2>
      <p>
        We work to keep Doctor Pages available and secure, but it is provided &ldquo;as is&rdquo;
        without a guarantee of uninterrupted service. To the extent the law allows, we are not
        liable for indirect losses, lost income, or missed appointments, and our total liability
        to you is limited to the fees you paid us in the 12 months before the claim.
      </p>

      <h2>8. Ending your account</h2>
      <p>
        You can close your account at any time by contacting us. We will unpublish your site
        and delete your data as described in the Privacy Policy. We may close accounts that
        seriously or repeatedly break these terms.
      </p>

      <h2>9. Changes and governing law</h2>
      <p>
        We may update these terms; we will tell you by email or in the dashboard before material
        changes take effect. These terms are governed by the laws of Bangladesh, and disputes
        are subject to the courts of Dhaka.
      </p>

      <h2>10. Contact</h2>
      <p>
        {OPERATOR} · <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </>
  );
}
