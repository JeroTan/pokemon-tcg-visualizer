import recorded from "@/features/catalog/fixtures/expanded-bans.json";
import { mapCatalogCard } from "@/features/catalog/catalog-client";
import type { Card } from "@/domain/card";

export interface BannedPrinting {
  name: string;
  setName: string;
  number: string;
  id?: string;
  catalogAbsent?: string;
}
/** pokemon.com Expanded banned list, read 2026-12-01. All 27 listed card groups. */
export const expandedBans: readonly BannedPrinting[] = [
  { name: "Archeops", setName: "Noble Victories", number: "67", id: "bw3-67" },
  { name: "Archeops", setName: "Dark Explorers", number: "110", id: "bw5-110" },
  { name: "Sableye", setName: "Dark Explorers", number: "62", id: "bw5-62" },
  {
    name: "Chip-Chip Ice Axe",
    setName: "Unbroken Bonds",
    number: "165",
    id: "sm10-165",
  },
  {
    name: "Lt. Surge’s Strategy",
    setName: "Unbroken Bonds",
    number: "178",
    id: "sm10-178",
  },
  { name: "Mismagius", setName: "Unbroken Bonds", number: "78", id: "sm10-78" },
  { name: "Delinquent", setName: "BREAKpoint", number: "98", id: "xy9-98" },
  { name: "Delinquent", setName: "BREAKpoint", number: "98a", id: "xy9-98a" },
  { name: "Delinquent", setName: "BREAKpoint", number: "98b", id: "xy9-98b" },
  {
    name: "Puzzle of Time",
    setName: "BREAKpoint",
    number: "109",
    id: "xy9-109",
  },
  { name: "Duskull", setName: "Cosmic Eclipse", number: "83", id: "sm12-83" },
  {
    name: "Island Challenge Amulet",
    setName: "Cosmic Eclipse",
    number: "194",
    id: "sm12-194",
  },
  {
    name: "Island Challenge Amulet",
    setName: "Cosmic Eclipse",
    number: "265",
    id: "sm12-265",
  },
  {
    name: "Scoop Up Net",
    setName: "Rebel Clash",
    number: "165",
    id: "swsh2-165",
  },
  {
    name: "Scoop Up Net",
    setName: "Rebel Clash",
    number: "207",
    id: "swsh2-207",
  },
  {
    name: "Flapple",
    setName: "SWSH Black Star Promos",
    number: "SWSH022",
    id: "swshp-SWSH022",
  },
  {
    name: "Forest of Giant Plants",
    setName: "Ancient Origins",
    number: "74",
    id: "xy7-74",
  },
  {
    name: "Hex Maniac",
    setName: "Ancient Origins",
    number: "75",
    id: "xy7-75",
  },
  {
    name: "Hex Maniac",
    setName: "Ancient Origins",
    number: "75a",
    id: "xy7-75a",
  },
  { name: "Ghetsis", setName: "Plasma Freeze", number: "101", id: "bw9-101" },
  { name: "Ghetsis", setName: "Plasma Freeze", number: "115", id: "bw9-115" },
  {
    name: "Jessie & James",
    setName: "Hidden Fates",
    number: "58",
    id: "sm115-58",
  },
  {
    name: "Jessie & James",
    setName: "Hidden Fates",
    number: "68",
    id: "sm115-68",
  },
  {
    name: "Lt. Surge’s Strategy",
    setName: "Hidden Fates",
    number: "60",
    id: "sm115-60",
  },
  {
    name: "Lysandre's Trump Card",
    setName: "Phantom Forces",
    number: "99",
    id: "xy4-99",
  },
  {
    name: "Lysandre's Trump Card",
    setName: "Phantom Forces",
    number: "118",
    id: "xy4-118",
  },
  {
    name: "Marshadow",
    setName: "SM Black Star Promos",
    number: "SM85",
    id: "smp-SM85",
  },
  {
    name: "Maxie's Hidden Ball Trick",
    setName: "Primal Clash",
    number: "133",
    id: "xy5-133",
  },
  {
    name: "Maxie's Hidden Ball Trick",
    setName: "Primal Clash",
    number: "158",
    id: "xy5-158",
  },
  {
    name: "Medicham V",
    setName: "Evolving Skies",
    number: "185",
    id: "swsh7-185",
  },
  {
    name: "Medicham V",
    setName: "Evolving Skies",
    number: "186",
    id: "swsh7-186",
  },
  { name: "Milotic", setName: "Flashfire", number: "23", id: "xy2-23" },
  { name: "Oranguru", setName: "Ultra Prism", number: "114", id: "sm5-114" },
  { name: "Red Card", setName: "XY", number: "124", id: "xy1-124" },
  { name: "Red Card", setName: "Generations", number: "71", id: "g1-71" },
  {
    name: "Reset Stamp",
    setName: "Unified Minds",
    number: "206",
    id: "sm11-206",
  },
  {
    name: "Reset Stamp",
    setName: "Unified Minds",
    number: "253",
    id: "sm11-253",
  },
  { name: "Shaymin EX", setName: "Roaring Skies", number: "77", id: "xy6-77" },
  {
    name: "Shaymin EX",
    setName: "Roaring Skies",
    number: "77a",
    id: "xy6-77a",
  },
  {
    name: "Shaymin EX",
    setName: "Roaring Skies",
    number: "106",
    id: "xy6-106",
  },
  { name: "Unown", setName: "Lost Thunder", number: "90", id: "sm8-90" },
  { name: "Unown", setName: "Lost Thunder", number: "91", id: "sm8-91" },
  { name: "Flabébé", setName: "Forbidden Light", number: "83", id: "sm6-83" },
  { name: "Flapple", setName: "Rebel Clash", number: "22", id: "swsh2-22" },
  {
    name: "Flapple",
    setName: "Shining Fates Shiny Vault",
    number: "SV013",
    id: "swsh4.5sv-SV013",
  },
  {
    name: "Flapple",
    setName: "Astral Radiance Trainer Gallery",
    number: "TG02",
    id: "swsh10tg-TG02",
  },
  {
    name: "Marshadow",
    setName: "Shining Legends",
    number: "45",
    id: "sm3.5-45",
  },
  {
    name: "Medicham V",
    setName: "Evolving Skies",
    number: "83",
    id: "swsh7-83",
  },
  {
    name: "Reset Stamp",
    setName: "Unified Minds",
    number: "206a",
    catalogAbsent: "TCGdex has no record, checked 2026-12-01",
  },
];
/** Recorded rules text makes ban overrides independent of live Catalog flags. */
export const expandedBannedCards: readonly Card[] = recorded.map((card) =>
  mapCatalogCard({
    ...card,
    category: card.category as "Pokemon" | "Trainer" | "Energy",
  }),
);
export const legalityRules = {
  rotation: "2026-04-10",
  bannedListRead: "2026-12-01",
  rotationSource:
    "https://www.pokemon.com/us/pokemon-news/2026-pokemon-tcg-standard-format-rotation-announcement",
  bannedSource:
    "https://www.pokemon.com/us/play-pokemon/about/pokemon-tcg-banned-card-list",
} as const;
