import { legalityRules } from "./expanded-bans";
import type { Card } from "@/domain/card";
import type { DeckEntry, Format } from "./deck-store";
export interface LegalityViolation {
  kind: "legality";
  code: "L1" | "L2" | "L4";
  message: string;
  cardIds: string[];
}
import { normalizeCardName } from "./construction-rules";

/** Missing legacy rules fields must never create evidence of an identical reprint. */
function rulesKey(card: Card): string {
  const name = normalizeCardName(card.name);
  const text = (value: string | number | undefined) =>
    normalizeCardName(String(value ?? ""));
  if (card.category !== "Pokémon") {
    return JSON.stringify([name, card.category]);
  }
  if (
    card.hp === undefined ||
    card.attacks.some((a) => !a.cost) ||
    card.abilities.some((a) => !a.type)
  )
    return JSON.stringify([name, card.category, card.id]);
  return JSON.stringify([
    name,
    card.category,
    card.hp,
    card.attacks.map((a) => [
      text(a.name),
      a.cost!.map(text).sort(),
      text(a.damage),
      text(a.effect),
    ]),
    card.abilities.map((a) => [text(a.type), text(a.name), text(a.effect)]),
  ]);
}
export interface LegalityResult {
  legal: boolean;
  via?: string;
  code?: LegalityViolation["code"];
}
/** Printings and banned Cards are evidence supplied by the caller; no I/O. */
export function cardLegality(
  card: Card,
  format: Format,
  printings: readonly Card[],
  banned: readonly Card[],
): LegalityResult {
  const evidence = new Map([
    [card.id, card],
    ...printings.map((p) => [p.id, p] as const),
  ]);
  card = evidence.get(card.id)!;
  const key = rulesKey(card);
  const group = [...evidence.values()].filter((p) => rulesKey(p) === key);
  if (
    format === "expanded" &&
    banned.some((b) => b.id === card.id || rulesKey(b) === key)
  )
    return { legal: false, code: "L4" };
  const legal = group.find((p) => p.legal[format] === true);
  if (legal)
    return { legal: true, via: legal.id === card.id ? undefined : legal.id };
  return { legal: false, code: format === "standard" ? "L1" : "L2" };
}
export function validateLegality(
  entries: readonly DeckEntry[],
  format: Format,
  printings: readonly Card[],
  banned: readonly Card[],
): LegalityViolation[] {
  const evidence = [
    ...new Map([
      ...entries.map((e) => [e.cardId, e.snapshot] as const),
      ...printings.map((p) => [p.id, p] as const),
    ]).values(),
  ];
  const groups = new Map<
    string,
    { entry: DeckEntry; code: LegalityViolation["code"] }[]
  >();
  for (const entry of entries) {
    const result = cardLegality(entry.snapshot, format, evidence, banned);
    if (result.legal) continue;
    const code = result.code!;
    const key = JSON.stringify([
      normalizeCardName(entry.snapshot.name),
      code,
      entry.snapshot.category,
    ]);
    groups.set(key, [...(groups.get(key) ?? []), { entry, code }]);
  }
  return [...groups.values()].map((group) => {
    const illegal = group.map((g) => g.entry);
    const code = group[0].code;
    const name = illegal[0].snapshot.name;
    return {
      kind: "legality",
      code,
      message:
        code === "L4"
          ? `L4: ${name} is banned in Expanded (banned list read ${legalityRules.bannedListRead}). Illegal printings: ${illegal.map((e) => e.cardId).join(", ")}.`
          : `${code === "L1" ? "L1/L2" : "L2"}: ${name} is not legal in ${format === "standard" ? "Standard" : "Expanded"}${format === "standard" ? ` (2026 rotation, effective ${legalityRules.rotation})` : " (Black & White onward)"}. ${illegal[0].snapshot.category === "Pokémon" ? "No legal printing of this exact Pokémon was found." : "No legal printing of this Card Name was found."} Illegal printings: ${illegal.map((e) => e.cardId).join(", ")}.`,
      cardIds: illegal.map((e) => e.cardId),
    };
  });
}
