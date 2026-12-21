import { DoctorSidebar } from '@/components/doctor-sidebar';
import { RoleGate } from '@/components/role-gate';
import { EmailVerifyBanner } from '@/components/email-verify-banner';

export default function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGate allow="doctor">
      <div className="flex min-h-screen bg-[#f8fafb]">
        <DoctorSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 px-6 py-4 backdrop-blur">
            <h1 className="text-sm font-medium text-slate-500">Doctor Portal</h1>
          </header>
          <EmailVerifyBanner />
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </RoleGate>
  );
}
