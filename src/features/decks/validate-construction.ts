import {
  isAceSpec,
  normalizeCardName,
  unlimitedCopyNames,
} from "./construction-rules";
import type { DeckEntry } from "./deck-store";

export type Violation =
  ConstructionViolation | import("./validate-legality").LegalityViolation;
export interface ConstructionViolation {
  kind: "construction";
  code: string;
  message: string;
  cardIds: string[];
}

/** Pure construction checks. Inputs are persisted, positive-quantity Deck entries. */
export function validateConstruction(
  entries: readonly DeckEntry[],
): Violation[] {
  const violations: Violation[] = [];
  const total = entries.reduce((sum, entry) => sum + entry.qty, 0);
  if (total !== 60) {
    const difference = Math.abs(60 - total);
    violations.push({
      kind: "construction",
      code: "C1",
      message: `You have ${total} ${total === 1 ? "card" : "cards"}. ${total < 60 ? "Add" : "Remove"} ${difference} ${difference === 1 ? "card" : "cards"} to reach 60.`,
      cardIds: entries.map((entry) => entry.cardId),
    });
  }
  if (
    !entries.some(
      ({ snapshot }) =>
        snapshot.category === "Pokémon" && snapshot.stage === "Basic",
    )
  ) {
    violations.push({
      kind: "construction",
      code: "C2",
      message: "You have 0 Basic Pokémon. Add at least 1 Basic Pokémon.",
      cardIds: entries.map((entry) => entry.cardId),
    });
  }
  const groups = new Map<string, DeckEntry[]>();
  for (const entry of entries) {
    const name = normalizeCardName(entry.snapshot.name);
    const group = groups.get(name);
    if (group) group.push(entry);
    else groups.set(name, [entry]);
  }
  for (const [name, group] of groups) {
    const limited = group.filter(
      ({ snapshot }) => snapshot.energyKind !== "Basic",
    );
    const copies = limited.reduce((sum, entry) => sum + entry.qty, 0);
    if (copies > 4 && !unlimitedCopyNames.has(name)) {
      violations.push({
        kind: "construction",
        code: "C3",
        message: `You have ${copies} copies of ${group[0].snapshot.name}. The limit is 4.`,
        cardIds: limited.map((entry) => entry.cardId),
      });
    }
  }
  for (const [name, group] of groups) {
    const copies = group.reduce((sum, entry) => sum + entry.qty, 0);
    if (name.includes("◇") && copies > 1) {
      violations.push({
        kind: "construction",
        code: "C8",
        message: `You have ${copies} copies of ${group[0].snapshot.name}. The limit for this Prism Star Card Name is 1.`,
        cardIds: group.map((entry) => entry.cardId),
      });
    }
  }
  const radiant = entries.filter(({ snapshot }) =>
    normalizeCardName(snapshot.name).startsWith("radiant "),
  );
  const radiantCount = radiant.reduce((sum, entry) => sum + entry.qty, 0);
  if (radiantCount > 1) {
    violations.push({
      kind: "construction",
      code: "C6",
      message: `You have ${radiantCount} Radiant Pokémon: ${radiant.map((entry) => entry.snapshot.name).join(", ")}. The limit is 1.`,
      cardIds: radiant.map((entry) => entry.cardId),
    });
  }
  const aceSpec = entries.filter(({ snapshot }) => isAceSpec(snapshot));
  const aceCount = aceSpec.reduce((sum, entry) => sum + entry.qty, 0);
  if (aceCount > 1) {
    violations.push({
      kind: "construction",
      code: "C7",
      message: `You have ${aceCount} ACE SPEC cards: ${aceSpec.map((entry) => entry.snapshot.name).join(", ")}. The limit is 1.`,
      cardIds: aceSpec.map((entry) => entry.cardId),
    });
  }
  return violations;
}
