type IconProps = {
  className?: string;
};

function Svg({
  className = "h-3.5 w-3.5",
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function IconHome(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
    </Svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3.5V7M16 3.5V7M3.5 10h17" />
    </Svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4.5l3 2" />
    </Svg>
  );
}

export function IconTrophy(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H5a3 3 0 0 0 3 3M17 6h2a3 3 0 0 1-3 3" />
    </Svg>
  );
}

/** Copa rellena para 1º/2º (oro) o 3º/4º (plata) en clasificación de zona */
export function IconCup({
  variant = "gold",
  className = "h-4 w-4",
}: {
  variant?: "gold" | "silver";
  className?: string;
}) {
  const fill = variant === "gold" ? "#D4A017" : "#9CA3AF";
  const stroke = variant === "gold" ? "#B8860B" : "#6B7280";
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      <path
        d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H5a3 3 0 0 0 3 3M17 6h2a3 3 0 0 1-3 3"
        fill="none"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconResults(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 19V5M4 19h16" />
      <path d="M8 16V10M12 16V7M16 16v-3" />
    </Svg>
  );
}

export function IconUsers(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M3.5 18.5c.8-2.8 2.9-4.5 5.5-4.5s4.7 1.7 5.5 4.5" />
      <path d="M14 14.2c1.4-.5 3-.3 4.3.8 1 .8 1.6 2 1.7 3.5" />
    </Svg>
  );
}

export function IconWomen(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="9" r="4.5" />
      <path d="M12 13.5V20M9.5 17.5h5" />
    </Svg>
  );
}

export function IconMen(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10" cy="14" r="4.5" />
      <path d="M13.2 10.8 19 5M14.5 5H19v4.5" />
    </Svg>
  );
}

export function IconCategory(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 4.5 7.5v9L12 21l7.5-4.5v-9L12 3Z" />
      <path d="M12 12 4.5 7.5M12 12l7.5-4.5M12 12v9" />
    </Svg>
  );
}

export function IconZone(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 12 4.3a6.5 6.5 0 0 0-6.5 6.5C5.5 15.8 12 21 12 21Z" />
      <circle cx="12" cy="10.8" r="2.2" />
    </Svg>
  );
}

export function IconTag(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M20 13.2 12.8 20.4a2 2 0 0 1-2.8 0L3.6 14a2 2 0 0 1 0-2.8L10.8 4H20v9.2Z" />
      <circle cx="15.2" cy="8.8" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconFilter(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </Svg>
  );
}

export function IconLive(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="7" />
    </Svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-5" />
    </Svg>
  );
}

export function IconPending(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4.5M12 16h.01" />
    </Svg>
  );
}

export function IconScheduled(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3.5V7M16 3.5V7M3.5 10h17M9 15h6" />
    </Svg>
  );
}

export function IconGames(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17M3.5 12h17" />
      <path d="M6.2 6.2c2.4 1.2 3.4 3.2 3.4 5.8s-1 4.6-3.4 5.8M17.8 6.2c-2.4 1.2-3.4 3.2-3.4 5.8s1 4.6 3.4 5.8" />
    </Svg>
  );
}

export function IconPoints(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 3.5 2.1 5.3 5.7.4-4.4 3.6 1.4 5.5L12 15.6 7.2 18.3l1.4-5.5-4.4-3.6 5.7-.4L12 3.5Z" />
    </Svg>
  );
}

export function IconWin(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m5 13 4.5 4.5L19 8" />
    </Svg>
  );
}

/** Guante de boxeo (vista lateral) */
export function IconBoxingGlove(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.5 14.5c-2.2-.3-3.8-2.2-3.8-4.4C4.7 7.5 6.7 5.5 9.2 5.5h3.3c2.2 0 4 1.8 4 4v.8c0 1.6-.7 3-1.9 4l-1.1.9H10l-1.5-.7Z" />
      <path d="M10 14.8v3.2c0 1.2.9 2.2 2.1 2.2h.6c1 0 1.8-.8 1.8-1.8v-3.1" />
      <path d="M7.2 11.2h7.8" />
    </Svg>
  );
}

export function IconTeam(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1-3.2 3.4-5 7-5s6 1.8 7 5" />
    </Svg>
  );
}

export function IconChevron(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  );
}

export function IconSidebar(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M9.5 4.5v15" />
    </Svg>
  );
}

export function IconWhatsApp({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

export function IconLogout(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
      <path d="m15 8 4 4-4 4M9 12h10" />
    </Svg>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </Svg>
  );
}

export function BranchIcon({
  branch,
  className,
}: {
  branch: string;
  className?: string;
}) {
  return branch === "Damas" ? (
    <IconWomen className={className} />
  ) : (
    <IconMen className={className} />
  );
}
