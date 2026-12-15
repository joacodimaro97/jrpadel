export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
}) {
  return (
    <header>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="mt-1 font-display text-4xl tracking-tight text-[var(--ink)] md:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="mt-2 max-w-2xl text-[var(--muted)]">{description}</p>
      )}
    </header>
  );
}
