import { normalizeCardName } from "@/features/decks/construction-rules";
import { mapCardName, cardNameSpellings } from "@/domain/card-name";
import {
  decodeCardNumber,
  type Card,
  type CardCategory,
  type CardSummary,
} from "@/domain/card";
export type { Card, CardCategory, CardSummary } from "@/domain/card";
/** The only module that communicates with TCGdex. All paths are absolute API URLs. */
const API = "https://api.tcgdex.net/v2/en";
export const pokemonTypes = [
  "Grass",
  "Fire",
  "Water",
  "Lightning",
  "Psychic",
  "Fighting",
  "Darkness",
  "Metal",
  "Dragon",
  "Fairy",
  "Colorless",
] as const;
export type PokemonType = (typeof pokemonTypes)[number];
export interface CatalogSet {
  id: string;
  name: string;
}
export interface CardFilters {
  name?: string;
  category?: CardCategory;
  types?: PokemonType[];
  setId?: string;
}
export interface SearchCardsOptions extends CardFilters {
  page?: number;
  pageSize?: number;
  excludeSetId?: string;
}
interface ApiBrief {
  id: string;
  localId: string;
  name: string;
  image?: string;
}
interface ApiCard extends ApiBrief {
  category: "Pokemon" | "Trainer" | "Energy";
  set: CatalogSet;
  types?: string[];
  hp?: number;
  stage?: string;
  trainerType?: string;
  energyType?: "Normal" | "Special";
  suffix?: string;
  rarity?: string;
  regulationMark?: string;
  legal?: Card["legal"];
  updated?: string;
  effect?: string;
  attacks?: Card["attacks"];
  abilities?: Card["abilities"];
}

// One shared request queue also bounds concurrent detail work across Deck queries.
let active = 0;
const waiting: (() => void)[] = [];
async function request<T>(path: string): Promise<T> {
  if (active >= 4) await new Promise<void>((resolve) => waiting.push(resolve));
  else active++;
  try {
    const response = await fetch(`${API}/${path}`);
    if (!response.ok)
      throw new Error("TCGdex could not be reached. Please try again.");
    return (await response.json()) as T;
  } catch {
    throw new Error(
      "TCGdex could not be reached. Check your connection and try again.",
    );
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}
function summary(card: ApiBrief): CardSummary {
  return {
    id: card.id,
    ...mapCardName(card.name),
    number: decodeCardNumber(card.localId),
    setId: card.id.slice(0, -(card.localId.length + 1)),
    image: card.image,
  };
}
export function mapCatalogCard(card: ApiCard): Card {
  return {
    ...summary(card),
    category: card.category === "Pokemon" ? "Pokémon" : card.category,
    setId: card.set.id,
    setName: card.set.name,
    types: card.types ?? [],
    hp: card.hp,
    stage: card.stage,
    trainerCategory: card.trainerType,
    energyKind:
      card.energyType === "Normal"
        ? "Basic"
        : card.energyType === "Special"
          ? "Special"
          : undefined,
    suffix: card.suffix,
    rarity: card.rarity,
    regulationMark: card.regulationMark,
    legal: card.legal ?? {},
    updated: card.updated,
    effect: card.effect,
    attacks: (card.attacks ?? []).map(({ name, cost, damage, effect }) => ({
      name,
      cost: cost ?? [],
      damage,
      effect,
    })),
    abilities: (card.abilities ?? []).map(({ type, name, effect }) => ({
      type,
      name,
      effect,
    })),
  };
}
export function createCatalogClient() {
  let pocketIds: Promise<Set<string>> | undefined;
  let imageReadySet: Promise<{ id: string; total: number } | null> | undefined;
  function excludedSets() {
    pocketIds ??= request<{ sets: CatalogSet[] }>("series/tcgp")
      .then((series) => new Set(series.sets.map((set) => set.id)))
      .catch((error) => {
        pocketIds = undefined;
        throw error;
      });
    return pocketIds;
  }
  return {
    newestReleasedSet(): Promise<{ id: string; total: number } | null> {
      // Reuse the decision (and concurrent lookup) for this browser session.
      imageReadySet ??= (async () => {
        const excluded = await excludedSets();
        // TCGdex sorts full Set records before returning briefs (releaseDate is not in briefs).
        const sets = await request<
          (CatalogSet & { cardCount?: { total: number } })[]
        >("sets?sort:field=releaseDate&sort:order=DESC");
        const today = new Date().toISOString().slice(0, 10);
        for (const set of sets) {
          if (excluded.has(set.id)) continue;
          const detail = await request<{
            releaseDate: string;
            cardCount: { total: number };
            cards?: ApiBrief[];
          }>(`sets/${encodeURIComponent(set.id)}`);
          const cards = detail.cards ?? [];
          const withImages = cards.filter((card) => card.image?.trim()).length;
          if (
            detail.releaseDate &&
            detail.releaseDate <= today &&
            cards.length > 0 &&
            withImages / cards.length >= 0.8
          )
            return { id: set.id, total: detail.cardCount.total };
        }
        return null;
      })().catch((error) => {
        imageReadySet = undefined;
        throw error;
      });
      return imageReadySet;
    },
    async listPrintings(name: string, pageSize = 100): Promise<string[]> {
      const excluded = await excludedSets();
      const target = normalizeCardName(mapCardName(name).name);
      const ids = new Set<string>();
      for (const spelling of cardNameSpellings(name)) {
        let complete = false;
        for (let page = 1; page <= 100; page++) {
          const params = new URLSearchParams({
            name: `eq:${spelling}`,
            "pagination:page": String(page),
            "pagination:itemsPerPage": String(pageSize),
          });
          const cards = await request<ApiBrief[]>(`cards?${params}`);
          for (const card of cards) {
            const brief = summary(card);
            if (
              !excluded.has(brief.setId) &&
              normalizeCardName(brief.name) === target
            )
              ids.add(card.id);
          }
          if (cards.length < pageSize) {
            complete = true;
            break;
          }
        }
        if (!complete)
          throw new Error(
            "Too many printings to check safely. Please try again.",
          );
      }
      return [...ids];
    },
    async listSets(): Promise<CatalogSet[]> {
      const [sets, excluded] = await Promise.all([
        request<CatalogSet[]>("sets"),
        excludedSets(),
      ]);
      return sets
        .filter((set) => !excluded.has(set.id))
        .map(({ id, name }) => ({ id, name }));
    },
    async getCard(id: string): Promise<Card> {
      const excluded = await excludedSets();
      const card = await request<ApiCard>(`cards/${encodeURIComponent(id)}`);
      if (excluded.has(card.set.id))
        throw new Error(
          "TCG Pocket Cards belong to a different game and are not in this Catalog.",
        );
      return mapCatalogCard(card);
    },
    async searchCards({
      name,
      category,
      types,
      setId,
      excludeSetId,
      page = 1,
      pageSize = 48,
    }: SearchCardsOptions = {}) {
      const params = new URLSearchParams({
        "pagination:page": String(page),
        "pagination:itemsPerPage": String(pageSize),
      });
      if (name?.trim()) params.set("name", name.trim());
      if (category)
        params.set("category", category === "Pokémon" ? "Pokemon" : category);
      if (types?.length) params.set("types", types.join("|"));
      if (setId) params.set("set.id", `eq:${setId}`);
      if (excludeSetId) params.set("set.id", `neq:${excludeSetId}`);
      const excluded = await excludedSets();
      const cards = await request<ApiBrief[]>(`cards?${params}`);
      return {
        cards: cards.map(summary).filter((card) => !excluded.has(card.setId)),
        nextPage: cards.length === pageSize ? page + 1 : undefined,
      };
    },
  };
}

export const catalogClient = createCatalogClient();
