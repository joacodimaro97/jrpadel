import type { Branch, Category, TeamPair } from "@/lib/types";

export function findPair(
  pairs: TeamPair[],
  teamId: string | null | undefined,
  category: Category,
  branch: Branch
): TeamPair | null {
  if (!teamId) return null;
  return (
    pairs.find(
      (p) =>
        p.team_id === teamId &&
        p.category === category &&
        p.branch === branch
    ) ?? null
  );
}

export function formatPairNames(pair: TeamPair | null | undefined): string | null {
  if (!pair) return null;
  return `${pair.player1_name} / ${pair.player2_name}`;
}
