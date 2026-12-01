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
  card = printings.find((p) => p.id === card.id) ?? card;
  const key = rulesKey(card);
  const group = [card, ...printings].filter((p) => rulesKey(p) === key);
  if (
    format === "expanded" &&
    banned.some((b) => b.id === card.id || rulesKey(b) === key)
  )
    return { legal: false, code: "L4" };
  if (card.category === "Energy" && card.energyKind === "Basic")
    return { legal: true };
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
  const evidence = [...printings, ...entries.map((e) => e.snapshot)];
  const groups = new Map<string, DeckEntry[]>();
  for (const entry of entries) {
    const name = normalizeCardName(entry.snapshot.name);
    groups.set(name, [...(groups.get(name) ?? []), entry]);
  }
  const violations: LegalityViolation[] = [];
  for (const group of groups.values()) {
    const illegal = group.filter(
      (e) => !cardLegality(e.snapshot, format, evidence, banned).legal,
    );
    if (!illegal.length) continue;
    const code = illegal.some(
      (e) => cardLegality(e.snapshot, format, evidence, banned).code === "L4",
    )
      ? "L4"
      : format === "standard"
        ? "L1"
        : "L2";
    violations.push({
      kind: "legality",
      code,
      message:
        code === "L4"
          ? `L4: ${group[0].snapshot.name} is banned in Expanded (banned list read 2026-12-01). Illegal printings: ${illegal.map((e) => e.cardId).join(", ")}.`
          : `${code === "L1" ? "L1/L2" : "L2"}: ${group[0].snapshot.name} is not legal in ${format === "standard" ? "Standard" : "Expanded"}${format === "standard" ? " (2026 rotation, effective 2026-04-10)" : " (Black & White onward)"}. ${illegal.some((e) => e.snapshot.category === "Pokémon") ? "No legal printing of this exact Pokémon was found." : "No legal printing of this Card Name was found."} Illegal printings: ${illegal.map((e) => e.cardId).join(", ")}.`,
      cardIds: illegal.map((e) => e.cardId),
    });
  }
  return violations;
}
