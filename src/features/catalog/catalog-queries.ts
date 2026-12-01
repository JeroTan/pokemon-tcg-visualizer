import type { Card } from "@/domain/card";
import { mapCardName } from "@/domain/card-name";
import { normalizeCardName } from "@/features/decks/construction-rules";
import type { Format } from "@/features/decks/deck-store";
import { cardLegality } from "@/features/decks/validate-legality";
import { expandedBannedCards } from "@/features/decks/expanded-bans";
import { queryOptions } from "@tanstack/react-query";
import { catalogClient } from "./catalog-client";
export const cardQuery = (id: string) =>
  queryOptions({
    queryKey: ["catalog", "card", id],
    queryFn: () => catalogClient.getCard(id),
  });
export const setsQuery = queryOptions({
  queryKey: ["catalog", "sets"],
  queryFn: () => catalogClient.listSets(),
});

const day = 24 * 60 * 60 * 1000;
export const printingsQuery = (
  client: import("@tanstack/react-query").QueryClient,
  card: Card,
  format: Format,
) =>
  queryOptions({
    queryKey: [
      "catalog",
      "printings",
      normalizeCardName(mapCardName(card.name).name),
      format,
      card.category === "Pokémon" ? card.id : card.category,
    ],
    staleTime: day,
    queryFn: async () => {
      let target =
        client.getQueryData<Card>(cardQuery(card.id).queryKey) ?? card;
      const direct = cardLegality(target, format, [], expandedBannedCards);
      if (direct.legal || direct.code === "L4")
        return { cards: [target], incomplete: false };
      target = await client.fetchQuery({
        ...cardQuery(card.id),
        staleTime: day,
      });
      const cards = [target];
      const refreshed = cardLegality(target, format, [], expandedBannedCards);
      if (refreshed.legal || refreshed.code === "L4")
        return { cards, incomplete: false };
      const ids = await client.fetchQuery(
        queryOptions({
          queryKey: [
            "catalog",
            "printing-ids",
            normalizeCardName(mapCardName(target.name).name),
          ],
          staleTime: day,
          queryFn: () => catalogClient.listPrintings(target.name),
        }),
      );
      let incomplete = false;
      const candidates = ids.filter((id) => id !== target.id).reverse();
      for (let offset = 0; offset < candidates.length; offset += 4) {
        const batch = await Promise.allSettled(
          candidates
            .slice(offset, offset + 4)
            .map((id) =>
              client.fetchQuery({ ...cardQuery(id), staleTime: day }),
            ),
        );
        for (const result of batch) {
          if (result.status === "fulfilled") cards.push(result.value);
          else incomplete = true;
        }
        if (cardLegality(target, format, cards, expandedBannedCards).legal)
          return { cards, incomplete: false };
      }
      return { cards, incomplete };
    },
  });
