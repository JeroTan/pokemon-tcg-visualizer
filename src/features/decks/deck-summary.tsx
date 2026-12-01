import { Cards, Lightning, PawPrint } from "@phosphor-icons/react";
import { deckCounts } from "./deck-counts";
import type { Deck } from "./deck-store";

export function DeckBreakdown({
  deck,
  compact = false,
}: {
  deck: Deck;
  compact?: boolean;
}) {
  const { counts } = deckCounts(deck);
  const categories = [
    { name: "Pokémon" as const, Icon: PawPrint },
    { name: "Trainer" as const, Icon: Cards },
    { name: "Energy" as const, Icon: Lightning },
  ];
  return (
    <dl
      className={
        compact
          ? "grid grid-cols-3 gap-2"
          : "grid gap-3 sm:grid-cols-3 xl:grid-cols-1"
      }
    >
      {categories.map(({ name, Icon }) => (
        <div
          key={name}
          className={
            compact
              ? "min-w-0"
              : "flex items-center gap-3 rounded-panel border border-ink bg-surface p-3"
          }
        >
          <dt className="label flex items-center gap-3 break-words">
            {!compact && (
              <Icon size={32} className="shrink-0" aria-hidden="true" />
            )}
            {name}
          </dt>
          <dd className="font-bold tabular-nums">{counts[name]}</dd>
        </div>
      ))}
    </dl>
  );
}
