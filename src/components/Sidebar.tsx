"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconCalendar,
  IconClose,
  IconHome,
  IconLogout,
  IconMenu,
  IconResults,
  IconSettings,
  IconSidebar,
  IconTrophy,
  IconUsers,
  IconWhatsApp,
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
  { href: "/admin/posiciones", label: "Posiciones", Icon: IconTrophy },
  { href: "/admin/configuracion", label: "Configuración", Icon: IconSettings },
];

const STORAGE_KEY = "torneo-jr-sidebar-collapsed";

function isActive(pathname: string, href: string) {
  if (href === "/" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function LogoMark() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ink)] font-display text-lg leading-none text-white shadow-sm">
      J<span className="text-[#f87171]">R</span>
    </span>
  );
}

/** Tooltip lateral para el sidebar colapsado (solo desktop) */
function RailTooltip({ label, show }: { label: string; show: boolean }) {
  if (!show) return null;
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[var(--ink)] px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 md:block"
    >
      {label}
    </span>
  );
}

function Credit({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center gap-2 text-xs text-[var(--muted)] ${className}`}
    >
      <span className="font-mono text-[var(--jr-blue)]">{"</>"}</span>
      <span className="leading-tight">
        Diseñado y desarrollado por{" "}
        <span className="font-medium text-[var(--ink)]">Joaquin Dimaro</span>
      </span>
      <a
        href="https://wa.me/5493518103795"
        target="_blank"
        rel="noopener noreferrer"
        title="Escribime por WhatsApp"
        aria-label="WhatsApp de Joaquin Dimaro"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#16a34a] transition hover:bg-[var(--ok-soft)]"
      >
        <IconWhatsApp className="h-4 w-4" />
      </a>
    </div>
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
  const links = variant === "admin" ? adminLinks : publicLinks;
  const homeHref = variant === "admin" ? "/admin" : "/";
  const current = links.find((l) => isActive(pathname, l.href));

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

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

  const railWidth = collapsed ? "md:w-[4.5rem]" : "md:w-64";
  const contentPad = collapsed ? "md:pl-[4.5rem]" : "md:pl-64";

  return (
    <div
      className={`min-h-screen ${
        variant === "public" ? "app-public" : "bg-[var(--bg)]"
      }`}
    >
      {/* ───────── Header ───────── */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 border-b border-[var(--line)] bg-[var(--surface)]/85 backdrop-blur-md">
        {/* Zona logo: mismo ancho que el sidebar */}
        <div
          className={`flex shrink-0 items-center gap-2.5 px-4 transition-[width] duration-200 md:border-r md:border-[var(--line)] ${railWidth} ${
            collapsed ? "md:justify-center md:px-0" : ""
          }`}
        >
          <Link
            href={homeHref}
            className="flex items-center gap-2.5 rounded-xl transition hover:opacity-80"
            title="Torneo JR"
          >
            <LogoMark />
            <span
              className={`font-display text-2xl leading-none tracking-tight text-[var(--ink)] ${
                collapsed ? "md:hidden" : ""
              }`}
            >
              Torneo <span className="text-[var(--jr-blue)]">JR</span>
            </span>
          </Link>
          {variant === "admin" && !collapsed && (
            <span className="hidden rounded-md bg-[var(--jr-red-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--jr-red)] md:inline">
              Admin
            </span>
          )}
        </div>

        {/* Zona navegación */}
        <div className="flex min-w-0 flex-1 items-center gap-2 px-3 md:px-4">
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)] md:inline-flex"
            aria-label={collapsed ? "Expandir menú lateral" : "Colapsar menú lateral"}
            title={collapsed ? "Expandir menú" : "Colapsar menú"}
          >
            <IconSidebar className="h-[18px] w-[18px]" />
          </button>

          <span className="hidden h-5 w-px bg-[var(--line)] md:block" aria-hidden />

          <nav className="hidden min-w-0 items-center gap-0.5 overflow-x-auto md:flex">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition duration-150 ${
                    active
                      ? "text-[var(--ink)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  <link.Icon
                    className={`h-4 w-4 ${active ? "text-[var(--jr-blue)]" : ""}`}
                  />
                  {link.label}
                  {active && (
                    <span
                      className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-[var(--jr-blue)]"
                      aria-hidden
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Título de la página actual en móvil */}
          {current && (
            <span className="truncate text-sm font-medium text-[var(--muted)] md:hidden">
              {current.label}
            </span>
          )}

          <div className="ml-auto flex items-center gap-2">
            <Credit className="hidden xl:flex" />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-white text-[var(--ink)] shadow-sm transition hover:border-[var(--jr-blue)] hover:text-[var(--jr-blue)] md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <IconClose className="h-5 w-5" />
              ) : (
                <IconMenu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Overlay móvil */}
      <div
        className={`fixed inset-0 top-16 z-30 bg-black/30 backdrop-blur-[2px] transition-opacity duration-200 md:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setMobileOpen(false)}
        aria-hidden
      />

      {/* ───────── Sidebar ───────── */}
      <aside
        className={`fixed bottom-0 left-0 top-16 z-30 flex w-72 flex-col border-r border-[var(--line)] bg-[var(--surface)] transition-[width,transform] duration-200 ease-out md:translate-x-0 ${railWidth} ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className={`px-4 pb-2 pt-5 ${collapsed ? "md:px-0 md:pt-4" : ""}`}>
          <p
            className={`text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            {variant === "admin" ? "Administración" : "Navegación"}
          </p>
          {collapsed && (
            <span className="mx-auto hidden h-px w-6 bg-[var(--line)] md:block" />
          )}
        </div>

        <nav
          className={`flex flex-1 flex-col gap-1 px-3 ${
            collapsed ? "md:items-center md:px-0" : ""
          }`}
        >
          {links.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                aria-label={link.label}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-150 ${
                  collapsed ? "md:h-11 md:w-11 md:justify-center md:p-0" : ""
                } ${
                  active
                    ? "bg-[var(--jr-blue-soft)] text-[var(--jr-blue)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                }`}
              >
                {active && (
                  <span
                    className={`absolute inset-y-2 -left-3 w-1 rounded-r-full bg-[var(--jr-blue)] ${
                      collapsed ? "md:-left-[13px]" : ""
                    }`}
                    aria-hidden
                  />
                )}
                <link.Icon className="h-[18px] w-[18px]" />
                <span className={collapsed ? "md:hidden" : ""}>{link.label}</span>
                <RailTooltip label={link.label} show={collapsed} />
              </Link>
            );
          })}
        </nav>

        {/* Pie del sidebar */}
        <div
          className={`space-y-2 border-t border-[var(--line)] p-3 ${
            collapsed ? "md:flex md:flex-col md:items-center md:space-y-1 md:px-0" : ""
          }`}
        >
          {variant === "admin" ? (
            <>
              {userEmail && (
                <div
                  className={`group relative flex items-center gap-3 rounded-xl px-2 py-2 ${
                    collapsed ? "md:justify-center md:px-0" : ""
                  }`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--jr-blue-soft)] text-sm font-semibold uppercase text-[var(--jr-blue)]">
                    {userEmail.charAt(0)}
                  </span>
                  <span className={`min-w-0 ${collapsed ? "md:hidden" : ""}`}>
                    <span className="block text-[11px] text-[var(--muted)]">
                      Sesión iniciada
                    </span>
                    <span
                      className="block truncate text-sm font-medium text-[var(--ink)]"
                      title={userEmail}
                    >
                      {userEmail}
                    </span>
                  </span>
                  <RailTooltip label={userEmail} show={collapsed} />
                </div>
              )}

              <Link
                href="/"
                aria-label="Vista pública"
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)] ${
                  collapsed ? "md:h-10 md:w-10 md:justify-center md:p-0" : ""
                }`}
              >
                <IconHome className="h-[18px] w-[18px]" />
                <span className={collapsed ? "md:hidden" : ""}>Vista pública</span>
                <RailTooltip label="Vista pública" show={collapsed} />
              </Link>

              <form action={logoutAction}>
                <button
                  type="submit"
                  aria-label="Cerrar sesión"
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--jr-red)] transition hover:bg-[var(--jr-red-soft)] ${
                    collapsed ? "md:h-10 md:w-10 md:justify-center md:p-0" : ""
                  }`}
                >
                  <IconLogout className="h-[18px] w-[18px]" />
                  <span className={collapsed ? "md:hidden" : ""}>Cerrar sesión</span>
                  <RailTooltip label="Cerrar sesión" show={collapsed} />
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/admin"
              aria-label="Acceso admin"
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--ink)] ${
                collapsed ? "md:h-10 md:w-10 md:justify-center md:p-0" : ""
              }`}
            >
              <IconSettings className="h-[18px] w-[18px]" />
              <span className={collapsed ? "md:hidden" : ""}>Acceso admin</span>
              <RailTooltip label="Acceso admin" show={collapsed} />
            </Link>
          )}

          <Credit
            className={`rounded-xl bg-[var(--surface-2)] px-3 py-2.5 xl:hidden ${
              collapsed ? "md:hidden" : ""
            }`}
          />
        </div>
      </aside>

      {/* ───────── Contenido ───────── */}
      <main
        className={`min-h-screen pt-16 transition-[padding] duration-200 ${contentPad}`}
      >
        <div className="px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
