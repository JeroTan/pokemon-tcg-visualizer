/** Explicit TCGdex pictured-character aliases, verified by the lead 2026-12-01. */
const aliases: Record<string, { name: string; subtitle: string }> = {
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
export function mapCardName(name: string): { name: string; subtitle?: string } {
  return Object.hasOwn(aliases, name)
    ? aliases[name]
    : { name, subtitle: undefined };
}
