/** One Catalog printing; also the persisted snapshot used by Deck entries. */
export type CardCategory = "Pokémon" | "Trainer" | "Energy";
export const cardCategories: readonly CardCategory[] = [
  "Pokémon",
  "Trainer",
  "Energy",
];
export interface CardRuleText {
  name: string;
  effect?: string;
}
/** Missing fields mean a legacy snapshot; refresh before comparing reprints. */
export interface CardAttack extends CardRuleText {
  cost?: string[];
  damage?: string | number;
}
export interface CardAbility extends CardRuleText {
  type?: string;
}
export interface CardSummary {
  id: string;
  name: string;
  subtitle?: string;
  number: string;
  setId: string;
  image?: string;
}
export interface Card extends CardSummary {
  category: CardCategory;
  setName: string;
  types: string[];
  hp?: number;
  stage?: string;
  trainerCategory?: string;
  energyKind?: "Basic" | "Special";
  suffix?: string;
  rarity?: string;
  regulationMark?: string;
  legal: { standard?: boolean; expanded?: boolean };
  updated?: string;
  effect?: string;
  attacks: CardAttack[];
  abilities: CardAbility[];
}

/** Decode display text only. Card ids remain opaque, including percent escapes. */
export function decodeCardNumber(number: string) {
  try {
    return decodeURIComponent(number);
  } catch {
    return number;
  }
}
