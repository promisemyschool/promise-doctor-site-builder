import { AdminSidebar } from '@/components/admin-sidebar';
import { RoleGate } from '@/components/role-gate';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGate allow="admin">
      <div className="flex min-h-screen bg-[#f5f7fa]">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white px-6 py-4">
            <h1 className="text-sm font-medium text-slate-500">Platform Administration</h1>
          </header>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </RoleGate>
  );
}
