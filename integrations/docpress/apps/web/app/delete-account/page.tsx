import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT } from '../../lib/operator';

export const metadata: Metadata = { title: 'Delete your DocPress account' };

export default function DeleteAccount() {
  return (
    <main className="narrow">
      <div className="card">
        <h1>Delete your DocPress account</h1>
        <ol>
          <li><Link href="/">Sign in</Link> here or in the DocPress app.</li>
          <li>Open Settings (in the app: Account).</li>
          <li>Choose “Delete account” and confirm.</li>
        </ol>
        <p>This immediately removes your profile, patients, consultations, transcripts, recordings, prescriptions and imported medicines. Server backups expire on their normal cycle.</p>
        {CONTACT && <p>If you cannot sign in, write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a> from your registered address.</p>}
      </div>
    </main>
  );
}
