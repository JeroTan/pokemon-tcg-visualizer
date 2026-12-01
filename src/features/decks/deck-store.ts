import type { Table } from "dexie";
import { createDatabase } from "@/lib/db";

export type Format = "standard" | "expanded";
export type CardCategory = "Pokémon" | "Trainer" | "Energy";
export interface CardSnapshot {
  name: string;
  category: CardCategory;
  stage?: string;
  suffix?: string;
  trainerType?: string;
  energyType?: string;
  types?: string[];
  rarity?: string;
  regulationMark?: string;
  legal?: { standard: boolean; expanded: boolean };
  setId: string;
  localId: string;
  image?: string;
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
    return deck;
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
    async addCard(id: string, card: CardSnapshot & { id: string }, qty = 1) {
      quantity(qty);
      return update(id, (deck) => {
        const entry = deck.entries.find((entry) => entry.cardId === card.id);
        if (entry) {
          quantity(entry.qty + qty);
          entry.qty += qty;
        } else {
          const {
            name,
            category,
            stage,
            suffix,
            trainerType,
            energyType,
            types,
            rarity,
            regulationMark,
            legal,
            setId,
            localId,
            image,
          } = card;
          deck.entries.push({
            cardId: card.id,
            qty,
            snapshot: {
              name,
              category,
              stage,
              suffix,
              trainerType,
              energyType,
              types,
              rarity,
              regulationMark,
              legal,
              setId,
              localId,
              image,
            },
          });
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
      await decks.add(deck);
    },
    async listDecks(profileId: string): Promise<Deck[]> {
      return (await decks.where("profileId").equals(profileId).toArray()).sort(
        (a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id),
      );
    },
    async getDeck(
      profileId: string,
      deckId: string,
    ): Promise<Deck | undefined> {
      const deck = await decks.get(deckId);
      return deck?.profileId === profileId ? deck : undefined;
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
