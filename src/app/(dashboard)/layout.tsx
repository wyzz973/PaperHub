import { requireAuth } from "@/lib/auth";
import { NavSidebar } from "@/components/nav-sidebar";
import { NavHeader } from "@/components/nav-header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return (
    <div className="flex h-screen">
      <NavSidebar role={user.role} />
      <div className="flex flex-1 flex-col">
        <NavHeader userName={user.name} userId={user.id} avatarUrl={user.avatarUrl} />
        <main className="flex-1 overflow-y-auto bg-light-gray p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
