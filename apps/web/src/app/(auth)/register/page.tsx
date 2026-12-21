import { Suspense } from 'react';
import { RegisterForm } from './register-form';

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f6f3ec]" />}>
      <RegisterForm />
    </Suspense>
  );
}
