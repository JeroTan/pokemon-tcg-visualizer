import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { DeckEntry, Format } from "./deck-store";
import { printingsQuery } from "@/features/catalog/catalog-queries";
import { normalizeCardName } from "./construction-rules";
import { expandedBannedCards } from "./expanded-bans";
import { validateLegality } from "./validate-legality";

export function useFormatLegality(
  entries: readonly DeckEntry[],
  format: Format,
) {
  const client = useQueryClient();
  const names = [
    ...new Map(
      entries
        .filter((e) => e.snapshot.energyKind !== "Basic")
        .map((e) => [normalizeCardName(e.snapshot.name), e.snapshot.name]),
    ).values(),
  ];
  const queries = useQueries({
    queries: names.map((name) => printingsQuery(client, name)),
  });
  const printings = queries.flatMap((q) => q.data ?? []);
  return {
    violations: validateLegality(
      entries,
      format,
      printings,
      expandedBannedCards,
    ),
    printings,
    pending: queries.some((q) => q.isPending),
    error: queries.some((q) => q.isError),
  };
}
