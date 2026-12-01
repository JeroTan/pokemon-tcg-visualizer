/** Source: docs/rules.md C1–C9, owner-approved 2026-12-01. */
export const constructionRules = {
  effective: "2026-12-01",
  source:
    "https://asia.pokemon-card.com/hk-en/wp-content/uploads/sites/6/2025/10/EN_advanced_manual-2025.pdf",
};

/** C9: normalized Card Names exempt from the ordinary four-copy limit. Empty today. */
export const unlimitedCopyNames: ReadonlySet<string> = new Set<string>();

export function normalizeCardName(name: string): string {
  return name
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ")
    .replace(/[’‘ʼ]/gu, "'")
    .replace(/[“”]/gu, '"')
    .toLowerCase();
}

/** Exact set IDs verified by the lead against TCGdex /series, 2026-12-01.
 * All other set IDs are treated as Black & White or later for C7.
 */
const preBlackWhiteSets = new Set(
  `base1 base2 basep wp base3 base4 base5 gym1 gym2 neo1 neo2 si1 neo3 neo4 lc sp ecard1 bog ecard2 ecard3 ex1 ex2 ex3 ex4 ex5 ex5.5 ex6 ex7 ex8 ex9 ex10 exu ex11 ex12 ex13 ex14 ex15 ex16 np pop1 pop2 pop3 pop4 pop5 pop6 pop7 pop8 pop9 dpp dp1 dp2 dp3 dp4 dp5 dp6 dp7 pl1 pl2 pl3 pl4 ru1 hgss1 hgssp hgss2 hgss3 hgss4 col1 tk-ex-latia tk-ex-latio tk-ex-m tk-ex-p tk-dp-m tk-dp-l tk-hs-g tk-hs-r miscp jumbo`.split(
    " ",
  ),
);
const blackWhiteAceNames = new Set(
  [
    "Computer Search",
    "Crystal Edge",
    "Crystal Wall",
    "Gold Potion",
    "Dowsing Machine",
    "Scramble Switch",
    "Victory Piece",
    "Life Dew",
    "Rock Guard",
    "G Booster",
    "G Scope",
    "Master Ball",
    "Scoop Up Cyclone",
  ].map(normalizeCardName),
);

export function isAceSpec(card: {
  name: string;
  setId: string;
  rarity?: string;
}): boolean {
  return (
    card.rarity === "ACE SPEC Rare" ||
    (blackWhiteAceNames.has(normalizeCardName(card.name)) &&
      !preBlackWhiteSets.has(card.setId))
  );
}
