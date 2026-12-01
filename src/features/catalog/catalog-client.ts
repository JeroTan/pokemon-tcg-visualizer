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

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API}/${path}`);
  if (!response.ok)
    throw new Error("TCGdex could not be reached. Please try again.");
  return response.json() as Promise<T>;
}
function summary(card: ApiBrief): CardSummary {
  return {
    id: card.id,
    name: card.name,
    number: decodeCardNumber(card.localId),
    setId: card.id.slice(0, -(card.localId.length + 1)),
    image: card.image,
  };
}
export function createCatalogClient() {
  let pocketIds: Promise<Set<string>> | undefined;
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
      return {
        ...summary(card),
        category: card.category === "Pokemon" ? "Pokémon" : card.category,
        setId: card.set.id,
        setName: card.set.name,
        types: card.types ?? [],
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
        attacks: (card.attacks ?? []).map(({ name, effect }) => ({
          name,
          effect,
        })),
        abilities: (card.abilities ?? []).map(({ name, effect }) => ({
          name,
          effect,
        })),
      };
    },
    async searchCards({
      name,
      category,
      types,
      setId,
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
