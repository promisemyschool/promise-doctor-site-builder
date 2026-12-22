import { redirect } from 'next/navigation';

// Password resets now use a 4-digit code; old emailed links land here.
export default function ResetPasswordRedirect() {
  redirect('/forgot-password');
}
