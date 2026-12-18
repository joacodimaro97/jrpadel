"use client";

import { useMemo, useState } from "react";
import { BranchIcon, IconCup, IconTrophy } from "@/components/Icons";
import {
  buildCupBrackets,
  computeZoneStandings,
  pickTwoZones,
  resolveCupPodium,
} from "@/lib/zone-standings";
import {
  CATEGORIES,
  type Branch,
  type Category,
  type CupBracket,
  type CupMatchup,
  type CupPodium,
  type CupSide,
  type Match,
  type Team,
  type TeamPair,
  type TiebreakReason,
  type Zone,
  type ZoneStandingRow,
} from "@/lib/types";

const TIEBREAK_LABELS: Record<TiebreakReason, string> = {
  head_to_head: "Clasifica por partido entre sí",
  games_for: "Clasifica por más games a favor",
  games_against: "Clasifica por menos games en contra",
  draw: "Igualdad total · define sorteo del organizador",
};

function statusLabel(row: ZoneStandingRow): string {
  if (row.status === "missing_one") return "Le falta 1 partido";
  if (row.status === "no_matches") return "Sin partidos";
  return "";
}

function cupIconForPosition(position: number | null) {
  if (position === 1 || position === 2) {
    return <IconCup variant="gold" className="h-4 w-4" />;
  }
  if (position === 3 || position === 4) {
    return <IconCup variant="silver" className="h-4 w-4" />;
  }
  return null;
}

function ZoneTable({
  zoneName,
  rows,
}: {
  zoneName: string;
  rows: ZoneStandingRow[];
}) {
  if (!rows.length) {
    return (
      <div className="panel p-5">
        <h3 className="font-semibold text-[var(--ink)]">{zoneName}</h3>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Todavía no hay parejas cargadas en esta zona para esta categoría.
        </p>
      </div>
    );
  }

  const appliedTiebreaks = Array.from(
    new Set(
      rows
        .map((r) => r.tiebreak)
        .filter((t): t is TiebreakReason => Boolean(t))
    )
  );

  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-[var(--line)] px-4 py-3">
        <h3 className="font-semibold text-[var(--ink)]">{zoneName}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">Pareja</th>
              <th className="px-3 py-2.5 text-center font-medium" title="Partidos jugados">
                PJ
              </th>
              <th className="px-3 py-2.5 text-center font-medium" title="Partidos ganados">
                PG
              </th>
              <th className="px-3 py-2.5 text-center font-medium" title="Partidos perdidos">
                PP
              </th>
              <th className="px-3 py-2.5 text-center font-medium" title="Games a favor">
                GF
              </th>
              <th className="px-3 py-2.5 text-center font-medium" title="Games en contra">
                GC
              </th>
              <th className="px-3 py-2.5 text-center font-medium" title="Diferencia">
                Diff
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const pending = row.position == null;
              return (
                <tr
                  key={row.team_id}
                  className="border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-2)]/60"
                >
                  <td className="px-3 py-3">
                    {pending ? (
                      <span className="text-xs font-medium text-[var(--muted)]">—</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`rank ${
                            row.position === 1
                              ? "rank-1"
                              : row.position === 2
                                ? "rank-2"
                                : row.position === 3
                                  ? "rank-3"
                                  : ""
                          }`}
                        >
                          {row.position}
                        </span>
                        {cupIconForPosition(row.position)}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[var(--ink)]">{row.pair_names}</p>
                    <p className="text-xs text-[var(--muted)]">{row.team_name}</p>
                    {pending && (
                      <p className="mt-0.5 text-xs font-medium text-amber-700">
                        {statusLabel(row)}
                      </p>
                    )}
                    {!pending && row.tiebreak && (
                      <p
                        className={`mt-0.5 text-[11px] font-medium ${
                          row.tiebreak === "draw"
                            ? "text-amber-700"
                            : "text-[var(--jr-blue)]"
                        }`}
                      >
                        {TIEBREAK_LABELS[row.tiebreak]}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {row.matches_played}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {row.matches_won}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {row.matches_lost}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {row.games_for}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {row.games_against}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums font-medium">
                    {row.games_diff > 0 ? `+${row.games_diff}` : row.games_diff}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {appliedTiebreaks.length > 0 && (
        <div className="border-t border-[var(--line)] bg-[var(--surface-2)]/40 px-4 py-2.5 text-xs text-[var(--muted)]">
          {appliedTiebreaks.map((reason) => (
            <p key={reason}>
              <strong className="text-[var(--ink)]">Igualdad en Diff:</strong>{" "}
              {TIEBREAK_LABELS[reason]}.
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function SideBlock({ side }: { side: CupSide }) {
  if (!side.team_id) {
    return (
      <div className="min-w-0 flex-1 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-2)]/40 px-3 py-2.5">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
          {side.label}
        </p>
        <p className="mt-0.5 text-sm text-[var(--muted)]">Por definir</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5">
      <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
        {side.label}
      </p>
      <p className="mt-0.5 truncate font-semibold text-[var(--ink)]">
        {side.pair_names}
      </p>
      <p className="truncate text-xs text-[var(--muted)]">{side.team_name}</p>
    </div>
  );
}

function MatchupCard({ matchup }: { matchup: CupMatchup }) {
  return (
    <div className="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          {matchup.label}
        </p>
        <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)] ring-1 ring-[var(--line)]">
          a {matchup.games_to} games
        </span>
      </div>
      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <SideBlock side={matchup.side_a} />
        <span className="shrink-0 text-center text-xs font-bold text-[var(--muted)] sm:px-1">
          VS
        </span>
        <SideBlock side={matchup.side_b} />
      </div>
    </div>
  );
}

function CupPodiumTable({ podium }: { podium: CupPodium }) {
  const isGold = podium.cup === "oro";
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
      <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--surface-2)]/40 px-4 py-3">
        <IconCup variant={isGold ? "gold" : "silver"} className="h-4 w-4" />
        <h4 className="text-sm font-semibold text-[var(--ink)]">
          Tabla final · Copa de {isGold ? "oro" : "plata"}
        </h4>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th className="px-4 py-2.5 font-medium">Puesto</th>
              <th className="px-4 py-2.5 font-medium">Pareja</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">
                Equipo
              </th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">
                Zona
              </th>
            </tr>
          </thead>
          <tbody>
            {podium.rows.map((row) => (
              <tr
                key={`${podium.cup}-${row.place}`}
                className="border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-2)]/60"
              >
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`rank ${
                        row.place === 1
                          ? "rank-1"
                          : row.place === 2
                            ? "rank-2"
                            : row.place === 3
                              ? "rank-3"
                              : ""
                      }`}
                    >
                      {row.place}
                    </span>
                    {cupIconForPosition(row.place)}
                    <span className="font-medium text-[var(--ink)]">
                      {row.place_label}
                    </span>
                  </span>
                </td>
                <td className="px-4 py-3">
                  {row.status === "defined" ? (
                    <>
                      <p className="font-semibold text-[var(--ink)]">
                        {row.pair_names}
                      </p>
                      <p className="text-xs text-[var(--muted)] sm:hidden">
                        {row.team_name}
                        {row.zone_name ? ` · ${row.zone_name}` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">Por definir</p>
                  )}
                </td>
                <td className="hidden px-4 py-3 text-[var(--muted)] sm:table-cell">
                  {row.status === "defined" ? row.team_name : "—"}
                </td>
                <td className="hidden px-4 py-3 text-[var(--muted)] sm:table-cell">
                  {row.status === "defined" ? row.zone_name : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CupSection({
  bracket,
  podium,
}: {
  bracket: CupBracket;
  podium: CupPodium;
}) {
  const isGold = bracket.cup === "oro";
  return (
    <section className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconCup
            variant={isGold ? "gold" : "silver"}
            className="h-5 w-5"
          />
          <h3 className="font-semibold text-[var(--ink)]">
            Copa de {isGold ? "oro" : "plata"}
          </h3>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            isGold
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-200 text-slate-700"
          }`}
        >
          {isGold
            ? "semis/final a 9 · perdedores a 6"
            : `a ${bracket.games_to} games`}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {bracket.semis.map((semi) => (
          <MatchupCard key={semi.id} matchup={semi} />
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <MatchupCard matchup={bracket.final} />
        <MatchupCard matchup={bracket.losers} />
      </div>

      <CupPodiumTable podium={podium} />
    </section>
  );
}

export function ZoneClassification({
  zones,
  teams,
  pairs,
  matches,
}: {
  zones: Zone[];
  teams: Team[];
  pairs: TeamPair[];
  matches: Match[];
}) {
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [branch, setBranch] = useState<Branch>("Caballeros");
  const [rulesOpen, setRulesOpen] = useState(false);

  const { zoneA, zoneB } = useMemo(() => pickTwoZones(zones), [zones]);

  const zoneARows = useMemo(() => {
    if (!zoneA) return [];
    return computeZoneStandings({
      zone: zoneA,
      teams,
      pairs,
      matches,
      category,
      branch,
    });
  }, [zoneA, teams, pairs, matches, category, branch]);

  const zoneBRows = useMemo(() => {
    if (!zoneB) return [];
    return computeZoneStandings({
      zone: zoneB,
      teams,
      pairs,
      matches,
      category,
      branch,
    });
  }, [zoneB, teams, pairs, matches, category, branch]);

  const { gold, silver } = useMemo(
    () =>
      buildCupBrackets({
        zoneARows,
        zoneBRows,
        zoneAName: zoneA?.name,
        zoneBName: zoneB?.name,
      }),
    [zoneARows, zoneBRows, zoneA?.name, zoneB?.name]
  );

  const goldPodium = useMemo(
    () =>
      resolveCupPodium({
        cup: "oro",
        zoneARows,
        zoneBRows,
        matches,
        category,
        branch,
      }),
    [zoneARows, zoneBRows, matches, category, branch]
  );

  const silverPodium = useMemo(
    () =>
      resolveCupPodium({
        cup: "plata",
        zoneARows,
        zoneBRows,
        matches,
        category,
        branch,
      }),
    [zoneARows, zoneBRows, matches, category, branch]
  );

  if (!zoneA || !zoneB) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <IconTrophy className="h-5 w-5 text-[var(--jr-blue)]" />
          <h2 className="font-display text-2xl text-[var(--ink)]">
            Clasificación de zona
          </h2>
        </div>
        <p className="panel p-6 text-sm text-[var(--muted)]">
          Hacen falta dos zonas configuradas para armar la clasificación y los
          cruces de copa.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconTrophy className="h-5 w-5 text-[var(--jr-blue)]" />
            <h2 className="font-display text-2xl text-[var(--ink)]">
              Clasificación de zona
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setRulesOpen((open) => !open)}
            aria-expanded={rulesOpen}
            className="btn-secondary text-xs"
          >
            {rulesOpen ? "Ocultar reglamento" : "Cómo se clasifica"}
          </button>
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Posiciones por pareja según partidos de zona. Copa de oro: semis y
          final a 9, perdedores a 6. Copa de plata: todo a 6.
        </p>
      </div>

      {rulesOpen && (
        <div className="panel space-y-2 p-4 text-sm text-[var(--muted)]">
          <p className="font-semibold text-[var(--ink)]">
            Criterios de clasificación (por zona, categoría y rama)
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-[var(--ink)]">1º puesto:</strong> pareja
              que ganó los 2 partidos (clasifica a Copa de oro).
            </li>
            <li>
              <strong className="text-[var(--ink)]">4º puesto:</strong> pareja
              que perdió los 2 partidos (clasifica a Copa de plata).
            </li>
            <li>
              <strong className="text-[var(--ink)]">
                2º y 3º puesto (1 ganado y 1 perdido):
              </strong>{" "}
              el 2º va a Copa de oro y el 3º a Copa de plata. Se define en este
              orden:
              <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                <li>Mejor diferencia de games (GF − GC).</li>
                <li>Si empatan en diferencia: ganador del partido entre sí.</li>
                <li>Si no jugaron entre sí: más games a favor (GF).</li>
                <li>Si siguen empatados: menos games en contra (GC).</li>
                <li>Si persiste igualdad total: sorteo del organizador.</li>
              </ol>
            </li>
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={
              category === c
                ? "btn-primary text-sm"
                : "btn-secondary text-sm"
            }
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["Caballeros", "Damas"] as const).map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBranch(b)}
            className={`inline-flex items-center gap-1.5 text-sm ${
              branch === b ? "btn-primary" : "btn-secondary"
            }`}
          >
            <BranchIcon branch={b} className="h-3.5 w-3.5" />
            {b}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ZoneTable zoneName={zoneA.name} rows={zoneARows} />
        <ZoneTable zoneName={zoneB.name} rows={zoneBRows} />
      </div>

      <CupSection bracket={gold} podium={goldPodium} />
      <CupSection bracket={silver} podium={silverPodium} />
    </section>
  );
}
