import { DoctorShell } from '@/components/doctor-shell';
import { LoadingBlock } from '@/components/empty-state';
import { RoleGate } from '@/components/role-gate';

export default function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGate
      allow="doctor"
      fallback={
        <div className="flex min-h-screen bg-[#f8fafb]">
          <div className="hidden w-64 border-r border-slate-200 bg-white md:block" />
          <div className="flex-1 p-6">
            <LoadingBlock />
          </div>
        </div>
      }
    >
      <DoctorShell>{children}</DoctorShell>
    </RoleGate>
  );
}
