import { AppShell } from "@/components/Sidebar";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell variant="public">{children}</AppShell>;
}
