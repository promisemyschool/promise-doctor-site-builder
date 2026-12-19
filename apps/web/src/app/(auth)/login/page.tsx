import { Suspense } from 'react';
import { LoginForm } from './login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#d9f3ee,transparent_45%),#f7faf9] px-4">
      <Suspense
        fallback={
          <div className="h-80 w-full max-w-md animate-pulse rounded-xl bg-white shadow-sm" />
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
