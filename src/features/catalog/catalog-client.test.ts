// JSON fixtures recorded from https://api.tcgdex.net/v2/en on 2026-12-01.
// Paths: cards?name=Boss%27s%20Orders&pagination:page=1&pagination:itemsPerPage=3,
// cards/swsh2-154, cards/exu-%253F, cards?category=Energy&types=Fire&pagination:page=1&pagination:itemsPerPage=3,
// series/tcgp, cards?set.id=eq:A1&pagination:page=1&pagination:itemsPerPage=2.
// sets.json keeps four unmodified entries from GET /sets. Tests never make live calls.
import { afterEach, describe, expect, it, vi } from "vitest";
import bossOrders from "./fixtures/boss-orders.json";
import charizard from "./fixtures/charizard.json";
import unown from "./fixtures/unown.json";
import bossDetail from "./fixtures/boss-detail.json";
import sets from "./fixtures/sets.json";
import pocketCards from "./fixtures/pocket-cards.json";
import energy from "./fixtures/fire-energy.json";
import pocket from "./fixtures/pocket-series.json";
import { createCatalogClient } from "./catalog-client";

const requests: URL[] = [];
function serve(cards: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = new URL(input);
      requests.push(url);
      return new Response(
        JSON.stringify(url.pathname.endsWith("/series/tcgp") ? pocket : cards),
      );
    }),
  );
}
afterEach(() => {
  vi.unstubAllGlobals();
  requests.length = 0;
});

describe("Catalog client", () => {
  it("searches a bounded server page and keeps same-name Cards separate", async () => {
    serve(bossOrders);
    const result = await createCatalogClient().searchCards({
      name: "Boss's Orders",
      page: 2,
      pageSize: 3,
    });
    expect(result.cards.map((card) => card.id)).toEqual([
      "swsh4.5-58",
      "me01-114",
      "swsh9-132",
    ]);
    expect(result.nextPage).toBe(3);
    const url = requests.find((url) => url.pathname.endsWith("/cards"))!;
    expect(url.searchParams.get("name")).toBe("Boss's Orders");
    expect(url.searchParams.get("pagination:page")).toBe("2");
    expect(url.searchParams.get("pagination:itemsPerPage")).toBe("3");
    expect(result.cards[0]).toMatchObject({ setId: "swsh4.5", number: "58" });
  });
});

it("excludes Pocket Cards without ending pagination at a Pocket-only page", async () => {
  serve(pocketCards);
  const result = await createCatalogClient().searchCards({ pageSize: 2 });
  expect(result.cards).toEqual([]);
  expect(result.nextPage).toBe(2);
});
it("combines category, Type and exact set filters on the server and handles missing images", async () => {
  serve(energy);
  const result = await createCatalogClient().searchCards({
    category: "Energy",
    types: ["Fire"],
    setId: "tk-ex-latia",
    pageSize: 48,
  });
  expect(result.cards[0]).toMatchObject({
    name: "Fire Energy",
    setId: "tk-ex-latia",
    number: "10",
    image: undefined,
  });
  expect(result.nextPage).toBeUndefined();
  const url = requests.find((url) => url.pathname.endsWith("/cards"))!;
  expect(url.searchParams.get("category")).toBe("Energy");
  expect(url.searchParams.get("types")).toBe("Fire");
  expect(url.searchParams.get("set.id")).toBe("eq:tk-ex-latia");
});

it("maps Card detail, keeping Regulation Mark, dated Format Legality and Trainer Category", async () => {
  serve(bossDetail);
  const card = await createCatalogClient().getCard("swsh2-154");
  expect(card).toMatchObject({
    name: "Boss's Orders",
    subtitle: "Giovanni",
    category: "Trainer",
    trainerCategory: "Supporter",
    effect:
      "Switch 1 of your opponent's Benched Pokémon with their Active Pokémon.",
    setName: "Rebel Clash",
    number: "154",
    rarity: "Holo Rare",
    regulationMark: "D",
    legal: { standard: false, expanded: true },
    updated: "2026-08-20T17:19:17+01:00",
    types: [],
  });
  expect(card).not.toHaveProperty("pricing");
});
it("encodes the literal Card id once and maps Pokémon with no image", async () => {
  serve(unown);
  const card = await createCatalogClient().getCard("exu-%3F");
  expect(
    requests.some((url) => url.pathname.endsWith("/cards/exu-%253F")),
  ).toBe(true);
  expect(card).toMatchObject({
    id: "exu-%3F",
    image: undefined,
    hp: 60,
    stage: "Basic",
    types: ["Psychic"],
    number: "?",
    category: "Pokémon",
    attacks: [
      {
        name: "Hidden Power",
        cost: ["Colorless"],
        effect: unown.attacks[0].effect,
      },
    ],
    abilities: [
      {
        type: "Poke-POWER",
        name: "Shuffle",
        effect: unown.abilities[0].effect,
      },
    ],
  });
});
it("lists only physical TCG sets and rejects direct Pocket detail links", async () => {
  serve(sets);
  expect(await createCatalogClient().listSets()).toEqual([
    { id: "base1", name: "Base Set" },
    { id: "swsh2", name: "Rebel Clash" },
  ]);
  serve({
    ...unown,
    id: "A1-001",
    localId: "001",
    set: { id: "A1", name: "Genetic Apex" },
  });
  await expect(createCatalogClient().getCard("A1-001")).rejects.toThrow(
    "Pocket",
  );
});
it("reports API failure so the caller can offer retry", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("offline", { status: 503 })),
  );
  await expect(createCatalogClient().searchCards()).rejects.toThrow(
    "try again",
  );
});

it("fetches every physical printing of a normalized Card Name across bounded pages", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      requests.push(url);
      if (url.pathname.endsWith("/series/tcgp")) return Response.json(pocket);
      const page = Number(url.searchParams.get("pagination:page"));
      return Response.json(
        page === 1
          ? [
              {
                id: "swsh4.5-58",
                localId: "58",
                name: "Boss's Orders (Lysandre)",
              },
              { id: "A1-1", localId: "1", name: "Boss's Orders" },
            ]
          : page === 2
            ? [
                { id: "me01-114", localId: "114", name: "Boss’s Orders" },
                { id: "test-2", localId: "2", name: "Boss's Orders ex" },
              ]
            : [],
      );
    }),
  );
  expect(await createCatalogClient().listPrintings("Boss's Orders", 2)).toEqual(
    ["swsh4.5-58", "me01-114"],
  );
  expect(requests.filter((u) => u.pathname.endsWith("/cards"))).toHaveLength(3);
  expect(
    requests
      .find((u) => u.pathname.endsWith("/cards"))
      ?.searchParams.get("name"),
  ).toBe("orders");
});

it("maps attack damage and cost without dropping HP", async () => {
  serve(charizard);
  expect(await createCatalogClient().getCard(charizard.id)).toMatchObject({
    hp: 120,
    attacks: [
      {
        name: "Fire Spin",
        cost: ["Fire", "Fire", "Fire", "Fire"],
        damage: 100,
      },
    ],
  });
});
