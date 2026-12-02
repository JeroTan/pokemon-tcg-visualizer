import { useQueries, useQueryClient } from "@tanstack/react-query";
import type { Card } from "@/domain/card";
import type { DeckEntry, Format } from "./deck-store";
import { cardQuery, printingsQuery } from "@/features/catalog/catalog-queries";
import { expandedBannedCards } from "./expanded-bans";
import { cardLegality, validateLegality } from "./validate-legality";

export function useFormatLegality(
  entries: readonly DeckEntry[],
  format: Format,
) {
  const client = useQueryClient();
  // Observe cached details without fetching; current records override saved snapshots.
  const details = useQueries({
    queries: entries.map((e) => ({ ...cardQuery(e.cardId), enabled: false })),
  });
  const current = entries.map((e, i) => ({
    ...e,
    snapshot:
      client.getQueryData<Card>(cardQuery(e.cardId).queryKey) ??
      details[i].data ??
      e.snapshot,
  }));
  const known = current.map((e) => e.snapshot);
  const candidates = current.filter((e) => {
    const result = cardLegality(e.snapshot, format, known, expandedBannedCards);
    return !result.legal && result.code !== "L4";
  });
  const key = (e: DeckEntry) =>
    JSON.stringify(printingsQuery(client, e.snapshot, format).queryKey);
  const needs = [...new Map(candidates.map((e) => [key(e), e])).values()];
  const queries = useQueries({
    queries: needs.map((e) => printingsQuery(client, e.snapshot, format)),
  });
  const cached = entries
    .map(
      (e, i) =>
        client.getQueryData<Card>(cardQuery(e.cardId).queryKey) ??
        details[i].data,
    )
    .filter((card): card is Card => !!card);
  const printings = [...cached, ...queries.flatMap((q) => q.data?.cards ?? [])];
  const pendingEntries = needs.filter(
    (_, i) =>
      !queries[i].isPaused && (queries[i].isPending || queries[i].isFetching),
  );
  const incompleteEntries = needs.filter(
    (_, i) =>
      !queries[i].isFetching &&
      (queries[i].isPaused ||
        queries[i].isError ||
        queries[i].data?.incomplete),
  );
  const unsettledKeys = new Set(
    [...pendingEntries, ...incompleteEntries].map(key),
  );
  const unsettled = new Set(
    candidates.filter((e) => unsettledKeys.has(key(e))).map((e) => e.cardId),
  );
  return {
    violations: validateLegality(
      entries.filter((e) => !unsettled.has(e.cardId)),
      format,
      printings,
      expandedBannedCards,
    ),
    printings,
    pendingIds: candidates
      .filter((e) => pendingEntries.some((pending) => key(pending) === key(e)))
      .map((e) => e.cardId),
    incompleteIds: candidates
      .filter((e) =>
        incompleteEntries.some((incomplete) => key(incomplete) === key(e)),
      )
      .map((e) => e.cardId),
    pending: pendingEntries.length > 0,
    error: incompleteEntries.length > 0,
    pendingNames: [...new Set(pendingEntries.map((e) => e.snapshot.name))],
    incompleteNames: [
      ...new Set(incompleteEntries.map((e) => e.snapshot.name)),
    ],
    retry: () => Promise.allSettled(queries.map((q) => q.refetch())),
  };
}
