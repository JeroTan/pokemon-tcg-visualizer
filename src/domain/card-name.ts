import { normalizeCardName } from "@/features/decks/construction-rules";
/** Explicit TCGdex pictured-character aliases, verified by the lead 2026-12-01. */
const approvedAliases: Record<string, { name: string; subtitle: string }> = {
  "Boss's Orders (Giovanni)": { name: "Boss's Orders", subtitle: "Giovanni" },
  "Boss's Orders (Lysandre)": { name: "Boss's Orders", subtitle: "Lysandre" },
  "Professor's Research (Professor Magnolia)": {
    name: "Professor's Research",
    subtitle: "Professor Magnolia",
  },
  "Professor's Research (Professor Oak)": {
    name: "Professor's Research",
    subtitle: "Professor Oak",
  },
  "Professor's Research (Professor Juniper)": {
    name: "Professor's Research",
    subtitle: "Professor Juniper",
  },
};
const aliases = new Map(
  Object.entries(approvedAliases).map(([name, value]) => [
    normalizeCardName(name),
    value,
  ]),
);
export function mapCardName(name: string): { name: string; subtitle?: string } {
  return aliases.get(normalizeCardName(name)) ?? { name, subtitle: undefined };
}
/** Exact Catalog spellings, limited to the five approved character aliases. */
export function cardNameSpellings(raw: string): string[] {
  const mapped = mapCardName(raw).name;
  const target = normalizeCardName(mapped);
  const matching = Object.entries(approvedAliases).filter(
    ([, value]) => normalizeCardName(value.name) === target,
  );
  const canonical =
    matching[0]?.[1].name ??
    mapped
      .normalize("NFC")
      .trim()
      .replace(/\s+/gu, " ")
      .replace(/[’‘ʼ]/gu, "'");
  return [
    ...new Set(
      [canonical, ...matching.map(([name]) => name)].flatMap((name) => [
        name,
        name.replace(/'/gu, "’"),
      ]),
    ),
  ];
}
