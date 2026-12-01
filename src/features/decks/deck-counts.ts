import type { Deck } from "./deck-store";

export function deckCounts(deck: Deck) {
  const counts = { Pokémon: 0, Trainer: 0, Energy: 0 };
  for (const entry of deck.entries)
    counts[entry.snapshot.category] += entry.qty;
  return { counts, total: counts.Pokémon + counts.Trainer + counts.Energy };
}
