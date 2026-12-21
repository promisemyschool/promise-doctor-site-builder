import { DoctorShell } from '@/components/doctor-shell';
import { RoleGate } from '@/components/role-gate';

export default function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGate allow="doctor">
      <DoctorShell>{children}</DoctorShell>
    </RoleGate>
  );
}
