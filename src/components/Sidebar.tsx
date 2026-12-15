"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconCalendar,
  IconHome,
  IconResults,
  IconTrophy,
  IconUsers,
} from "@/components/Icons";
import { logoutAction } from "@/lib/actions/auth";

const publicLinks = [
  { href: "/", label: "Inicio", Icon: IconHome },
  { href: "/partidos", label: "Partidos", Icon: IconCalendar },
  { href: "/resultados", label: "Resultados", Icon: IconResults },
  { href: "/posiciones", label: "Posiciones", Icon: IconTrophy },
];

const adminLinks = [
  { href: "/admin", label: "Panel", Icon: IconHome },
  { href: "/admin/equipos", label: "Equipos", Icon: IconUsers },
  { href: "/admin/partidos", label: "Partidos", Icon: IconCalendar },
  { href: "/admin/resultados", label: "Resultados", Icon: IconResults },
  { href: "/admin/configuracion", label: "Configuración", Icon: IconTrophy },
];

const STORAGE_KEY = "torneo-jr-sidebar-collapsed";

function LogoMark() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ink)] font-display text-lg leading-none text-white">
      J<span className="text-[#f87171]">R</span>
    </span>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-2xl tracking-tight text-[var(--ink)]">
        Torneo <span className="text-[var(--jr-blue)]">JR</span>
      </span>
    </span>
  );
}

function ChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={`h-4 w-4 transition-transform duration-200 ${
        collapsed ? "rotate-180" : ""
      }`}
      aria-hidden
    >
      <path
        d="M12.5 4.5 7 10l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppShell({
  variant = "public",
  children,
  userEmail,
}: {
  variant?: "public" | "admin";
  children: React.ReactNode;
  userEmail?: string | null;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const links = variant === "admin" ? adminLinks : publicLinks;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div
      className={`min-h-screen transition-[padding] duration-200 ${
        variant === "public" ? "app-public" : "bg-[var(--bg)]"
      } ${!ready || !collapsed ? "md:pl-64" : "md:pl-0"}`}
    >
      {/* Barra móvil */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--surface)]/85 px-4 backdrop-blur md:hidden">
        <Link
          href={variant === "admin" ? "/admin" : "/"}
          className="rounded-xl transition hover:opacity-80 active:opacity-70"
        >
          <Logo />
        </Link>
        <button
          type="button"
          className="rounded-xl border border-[var(--line)] bg-white px-3 py-1.5 text-sm font-medium text-[var(--ink)] shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:text-[var(--jr-blue)] hover:shadow-md active:translate-y-0"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? "Cerrar" : "Menú"}
        </button>
      </div>

      {/* Botón para expandir cuando está colapsado (desktop) */}
      {collapsed && (
        <button
          type="button"
          onClick={toggleCollapsed}
          className="fixed left-4 top-4 z-40 hidden items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)] shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:text-[var(--jr-blue)] hover:shadow-md active:translate-y-0 md:inline-flex"
          aria-label="Expandir menú"
        >
          <LogoMark />
          <ChevronIcon collapsed />
          <span>Menú</span>
        </button>
      )}

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] md:hidden"
          aria-label="Cerrar menú"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--line)] bg-[var(--surface)] transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:-translate-x-full" : "md:translate-x-0"}`}
      >
        <div className="flex items-start justify-between gap-2 px-4 pb-5 pt-6">
          <div className="min-w-0">
            <Link
              href={variant === "admin" ? "/admin" : "/"}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl transition hover:opacity-80"
            >
              <Logo />
            </Link>
            <p className="mt-2 pl-[46px] text-xs text-[var(--muted)]">
              {variant === "admin" ? "Administración" : "Pádel por equipos"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches) {
                toggleCollapsed();
              } else {
                setMobileOpen(false);
              }
            }}
            className="mt-0.5 hidden shrink-0 rounded-xl border border-[var(--line)] bg-white p-2 text-[var(--muted)] shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:text-[var(--jr-blue)] hover:shadow-md active:translate-y-0 md:inline-flex"
            aria-label="Colapsar menú"
            title="Colapsar menú"
          >
            <ChevronIcon collapsed={false} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="mt-0.5 inline-flex shrink-0 rounded-xl border border-[var(--line)] bg-white p-2 text-[var(--muted)] shadow-sm transition duration-150 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:text-[var(--jr-blue)] md:hidden"
            aria-label="Cerrar menú"
          >
            <ChevronIcon collapsed={false} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {links.map((link) => {
            const active =
              link.href === "/" || link.href === "/admin"
                ? pathname === link.href
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-150 ${
                  active
                    ? "bg-[var(--jr-blue-soft)] text-[var(--jr-blue)]"
                    : "text-[var(--muted)] hover:bg-[var(--jr-blue-soft)] hover:text-[var(--jr-blue)] active:bg-[var(--surface-2)]"
                }`}
              >
                {active && (
                  <span
                    className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[var(--jr-blue)]"
                    aria-hidden
                  />
                )}
                <link.Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--line)] p-4 text-sm">
          {variant === "admin" ? (
            <>
              {userEmail && (
                <div className="rounded-xl bg-[var(--surface-2)] px-3 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    Sesión
                  </p>
                  <p
                    className="mt-0.5 truncate font-medium text-[var(--ink)]"
                    title={userEmail}
                  >
                    {userEmail}
                  </p>
                </div>
              )}
              <form action={logoutAction}>
                <button type="submit" className="btn-secondary w-full text-xs">
                  Cerrar sesión
                </button>
              </form>
              <Link
                href="/"
                className="link inline-block text-[var(--muted)] hover:text-[var(--jr-blue)]"
                onClick={() => setMobileOpen(false)}
              >
                ← Vista pública
              </Link>
            </>
          ) : (
            <Link
              href="/admin"
              className="link text-[var(--muted)] hover:text-[var(--jr-blue)]"
              onClick={() => setMobileOpen(false)}
            >
              Acceso admin →
            </Link>
          )}
        </div>
      </aside>

      <main
        className={`px-4 pb-16 pt-16 md:px-8 ${
          collapsed ? "md:pt-20" : "md:pt-8"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
