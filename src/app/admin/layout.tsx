import { AppShell } from "@/components/Sidebar";
import { getSessionUser } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  return (
    <AppShell variant="admin" userEmail={user?.email ?? null}>
      {children}
    </AppShell>
  );
}
