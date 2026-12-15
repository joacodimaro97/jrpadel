import { LoginForm } from "@/components/admin/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center">
      <div className="panel p-8">
        <h1 className="font-display text-4xl text-[var(--court)]">
          Acceso admin
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Iniciá sesión para gestionar el torneo.
        </p>
        <LoginForm next={params.next ?? "/admin"} />
      </div>
    </div>
  );
}
