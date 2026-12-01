import { mapCardName } from "@/domain/card-name";
import { decodeCardNumber, type Card } from "@/domain/card";
import type { Table } from "dexie";
import { createDatabase } from "@/lib/db";

export type Format = "standard" | "expanded";
export type { CardCategory } from "@/domain/card";
export type CardSnapshot = Card;
/** Compatibility input for callers and snapshots saved before the shared Card model. */
interface LegacyCardSnapshot {
  name: string;
  category: Card["category"] | "Pokemon";
  setId: string;
  localId: string;
  image?: string;
  stage?: string;
  suffix?: string;
  trainerType?: string;
  energyType?: string;
  types?: string[];
  rarity?: string;
  regulationMark?: string;
  legal?: Card["legal"];
}

function normalizeSnapshot(id: string, card: Card | LegacyCardSnapshot): Card {
  const legacy = card as LegacyCardSnapshot;
  const current = card as Partial<Card>;
  return {
    id,
    ...mapCardName(card.name),
    subtitle: current.subtitle ?? mapCardName(card.name).subtitle,
    category: card.category === "Pokemon" ? "Pokémon" : card.category,
    setId: card.setId,
    setName: current.setName ?? card.setId,
    number: decodeCardNumber(current.number ?? legacy.localId),
    image: card.image,
    hp: current.hp,
    stage: card.stage,
    suffix: card.suffix,
    trainerCategory: current.trainerCategory ?? legacy.trainerType,
    energyKind:
      current.energyKind ??
      (legacy.energyType === "Normal" || legacy.energyType === "Basic"
        ? "Basic"
        : legacy.energyType === "Special"
          ? "Special"
          : undefined),
    types: card.types ?? [],
    rarity: card.rarity,
    regulationMark: card.regulationMark,
    legal: card.legal ?? {},
    updated: current.updated,
    effect: current.effect,
    attacks: current.attacks ?? [],
    abilities: current.abilities ?? [],
  };
}
function normalizeDeck(deck: Deck): Deck {
  return {
    ...deck,
    entries: deck.entries.map((entry) => ({
      ...entry,
      snapshot: normalizeSnapshot(entry.cardId, entry.snapshot),
    })),
  };
}
export interface DeckEntry {
  cardId: string;
  qty: number;
  snapshot: CardSnapshot;
}
export interface Deck {
  id: string;
  profileId: string;
  name: string;
  format: Format;
  entries: DeckEntry[];
  createdAt: number;
  updatedAt: number;
}
export class DeckNameError extends Error {}

function deckName(raw: string) {
  const name = raw.trim();
  if (!name) throw new DeckNameError("Enter a deck name.");
  if ([...name].length > 60)
    throw new DeckNameError("Use 60 characters or fewer.");
  return name;
}
function validFormat(format: Format) {
  if (format !== "standard" && format !== "expanded")
    throw new Error("Choose Standard or Expanded.");
  return format;
}

export function createDeckStore(databaseName = "pokemon-tcg-visualizer") {
  const db = createDatabase(databaseName);
  const decks: Table<Deck, string> = db.table("decks");
  async function requireDeck(id: string) {
    const deck = await decks.get(id);
    if (!deck) throw new Error("Deck not found.");
    return normalizeDeck(deck);
  }
  async function update(id: string, change: (deck: Deck) => void) {
    return db.transaction("rw", decks, async () => {
      const deck = await requireDeck(id);
      change(deck);
      deck.updatedAt = Date.now();
      await decks.put(deck);
      return deck;
    });
  }
  function quantity(qty: number, allowZero = false) {
    if (!Number.isSafeInteger(qty) || qty < (allowZero ? 0 : 1))
      throw new Error(
        "Use a whole number " +
          (allowZero ? "of zero or more." : "greater than zero."),
      );
  }
  return {
    async addCard(
      id: string,
      card: (Card | LegacyCardSnapshot) & { id: string },
      qty = 1,
    ) {
      quantity(qty);
      return update(id, (deck) => {
        const entry = deck.entries.find((entry) => entry.cardId === card.id);
        if (entry) {
          quantity(entry.qty + qty);
          entry.qty += qty;
          entry.snapshot = normalizeSnapshot(card.id, card);
        } else {
          deck.entries.push({
            cardId: card.id,
            qty,
            snapshot: normalizeSnapshot(card.id, card),
          });
        }
      });
    },
    async refreshSnapshots(id: string, cards: readonly Card[]) {
      const byId = new Map(cards.map((card) => [card.id, card]));
      return update(id, (deck) => {
        for (const entry of deck.entries) {
          const card = byId.get(entry.cardId);
          if (card) entry.snapshot = normalizeSnapshot(entry.cardId, card);
        }
      });
    },
    async setQuantity(id: string, cardId: string, qty: number) {
      quantity(qty, true);
      return update(id, (deck) => {
        const entry = deck.entries.find((entry) => entry.cardId === cardId);
        if (!entry) throw new Error("Card not found in this Deck.");
        if (qty === 0)
          deck.entries = deck.entries.filter(
            (entry) => entry.cardId !== cardId,
          );
        else entry.qty = qty;
      });
    },
    async removeCard(id: string, cardId: string) {
      return update(id, (deck) => {
        deck.entries = deck.entries.filter((entry) => entry.cardId !== cardId);
      });
    },
    async renameDeck(id: string, name: string) {
      return update(id, (deck) => {
        deck.name = deckName(name);
      });
    },
    async setFormat(id: string, format: Format) {
      return update(id, (deck) => {
        deck.format = validFormat(format);
      });
    },
    async deleteDeck(id: string): Promise<Deck> {
      return db.transaction("rw", decks, async () => {
        const deck = await requireDeck(id);
        await decks.delete(id);
        return deck;
      });
    },
    async restoreDeck(deck: Deck): Promise<void> {
      await decks.add(normalizeDeck(deck));
    },
    async listDecks(profileId: string): Promise<Deck[]> {
      return (await decks.where("profileId").equals(profileId).toArray())
        .map(normalizeDeck)
        .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
    },
    async getDeck(
      profileId: string,
      deckId: string,
    ): Promise<Deck | undefined> {
      const deck = await decks.get(deckId);
      return deck?.profileId === profileId ? normalizeDeck(deck) : undefined;
    },
    async createDeck(
      profileId: string,
      input: { name: string; format: Format },
    ): Promise<Deck> {
      const now = Date.now();
      const deck: Deck = {
        id: crypto.randomUUID(),
        profileId,
        name: deckName(input.name),
        format: validFormat(input.format),
        entries: [],
        createdAt: now,
        updatedAt: now,
      };
      await decks.add(deck);
      return deck;
    },
  };
}
export type DeckStore = ReturnType<typeof createDeckStore>;
export const deckStore = createDeckStore();
