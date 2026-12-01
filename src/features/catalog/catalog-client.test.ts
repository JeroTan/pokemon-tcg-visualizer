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
import imageReadySets from "./fixtures/image-ready-sets.json";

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

it("resolves N with one exact name request", async () => {
  serve(
    Array.from({ length: 7 }, (_, i) => ({
      id: `bw-${i}`,
      localId: String(i),
      name: "N",
    })),
  );
  expect(await createCatalogClient().listPrintings("N")).toHaveLength(7);
  const lookup = requests.filter((u) => u.pathname.endsWith("/cards"));
  expect(lookup).toHaveLength(1);
  expect(lookup[0].searchParams.get("name")).toBe("eq:N");
});
it("queries only exact canonical and approved alias spellings, including apostrophes", async () => {
  serve([]);
  await createCatalogClient().listPrintings("  Boss’s  Orders (Lysandre) ");
  expect(
    requests
      .filter((u) => u.pathname.endsWith("/cards"))
      .map((u) => u.searchParams.get("name")),
  ).toEqual([
    "eq:Boss's Orders",
    "eq:Boss’s Orders",
    "eq:Boss's Orders (Giovanni)",
    "eq:Boss’s Orders (Giovanni)",
    "eq:Boss's Orders (Lysandre)",
    "eq:Boss’s Orders (Lysandre)",
  ]);
});
it("pages an exact Card Name without silently losing printings", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      requests.push(url);
      if (url.pathname.endsWith("/series/tcgp")) return Response.json(pocket);
      return Response.json(
        url.searchParams.get("pagination:page") === "1"
          ? [
              { id: "bw-1", localId: "1", name: "N" },
              { id: "bw-2", localId: "2", name: "N" },
            ]
          : [],
      );
    }),
  );
  expect(await createCatalogClient().listPrintings("N", 2)).toEqual([
    "bw-1",
    "bw-2",
  ]);
  expect(requests.filter((u) => u.pathname.endsWith("/cards"))).toHaveLength(2);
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

it("finds the newest released physical Set in server release order, skipping future and Pocket Sets", async () => {
  const paths: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      paths.push(url.pathname + url.search);
      let data: unknown;
      if (url.pathname.endsWith("series/tcgp"))
        data = { sets: [{ id: "pocket" }] };
      else if (url.pathname.endsWith("/sets")) {
        expect(url.searchParams.get("sort:field")).toBe("releaseDate");
        expect(url.searchParams.get("sort:order")).toBe("DESC");
        data = [
          { id: "future" },
          { id: "pocket" },
          { id: "latest" },
          { id: "old" },
        ];
      } else
        data = {
          releaseDate: url.pathname.endsWith("future")
            ? "2999-01-01"
            : "2020-01-01",
          cardCount: { total: 120 },
          cards: [{ image: "https://assets.tcgdex.net/en/latest/1" }],
        };
      return new Response(JSON.stringify(data));
    }),
  );
  expect(await createCatalogClient().newestReleasedSet()).toEqual({
    id: "latest",
    total: 120,
  });
  expect(
    paths.some(
      (path) => path.endsWith("/sets/pocket") || path.endsWith("/sets/old"),
    ),
  ).toBe(false);
});
it("skips an image-less newest Set, accepts 80 percent coverage and caches the decision for the session", async () => {
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input);
    const data = url.pathname.endsWith("/series/tcgp")
      ? { sets: [] }
      : url.pathname.endsWith("/sets")
        ? imageReadySets.map(({ id, name }) => ({ id, name }))
        : imageReadySets.find((set) =>
            url.pathname.endsWith(`/sets/${set.id}`),
          );
    return new Response(JSON.stringify(data));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = createCatalogClient();
  const first = client.newestReleasedSet();
  expect(client.newestReleasedSet()).toBe(first);
  expect(await first).toEqual({ id: "ready", total: 5 });
  const calls = fetchMock.mock.calls.length;
  expect(await client.newestReleasedSet()).toEqual({ id: "ready", total: 5 });
  expect(fetchMock).toHaveBeenCalledTimes(calls);
});

it.each([
  { cards: [] },
  { cards: [{ image: " " }] },
  { cards: [{ image: "image" }, {}, {}, {}, {}] },
])("rejects empty or insufficient image coverage: %j", async ({ cards }) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      return new Response(
        JSON.stringify(
          url.pathname.endsWith("/series/tcgp")
            ? { sets: [] }
            : url.pathname.endsWith("/sets")
              ? [{ id: "thin" }]
              : {
                  releaseDate: "2020-01-01",
                  cards,
                  cardCount: { total: cards.length },
                },
        ),
      );
    }),
  );
  expect(await createCatalogClient().newestReleasedSet()).toBeNull();
});
it("turns a network exception into plain recovery copy", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }),
  );
  await expect(
    createCatalogClient().searchCards({ name: "Pikachu" }),
  ).rejects.toThrow("Check your connection and try again");
});
