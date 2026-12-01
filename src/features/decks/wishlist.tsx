import { Heart } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import type { DeckEntry } from "./deck-store";
import type { missingCopies } from "./missing-copies";

export function WishlistBadge({ totalMissing }: { totalMissing: number }) {
  if (!totalMissing) return null;
  return (
    <span className="label inline-flex items-center gap-2 rounded-pill border-2 bg-blue-200 px-3 py-2 tabular-nums">
      <Heart size={20} weight="bold" aria-hidden="true" />
      WISHLIST · {totalMissing} missing
    </span>
  );
}

export function CardsToCollect({
  entries,
  copies,
}: {
  entries: readonly DeckEntry[];
  copies: ReturnType<typeof missingCopies>;
}) {
  return (
    <section className="space-y-3">
      <h3>Cards to collect</h3>
      <ul role="list" aria-label="Cards to collect" className="space-y-3">
        {copies.entries
          .filter((entry) => entry.missing > 0)
          .map(({ cardId, missing }) => {
            const card = entries.find(
              (entry) => entry.cardId === cardId,
            )!.snapshot;
            return (
              <li key={cardId}>
                <Link
                  to={`/cards/card/${encodeURIComponent(cardId)}`}
                  className="brutal-press block min-h-11 space-y-1 break-words rounded-field border-2 bg-surface p-3"
                >
                  <span className="block font-bold underline">
                    {card.name}
                    {card.subtitle ? ` · ${card.subtitle}` : ""}
                  </span>
                  <span className="block text-ink-muted">
                    {card.setName} · #{card.number}
                  </span>
                  <span className="block font-bold tabular-nums">
                    {missing} missing
                  </span>
                </Link>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
