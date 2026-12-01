import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";
import fixtures from "./fixtures/legality-cards.json";
import { printingsQuery } from "./catalog-queries";
import { mapCatalogCard, createCatalogClient } from "./catalog-client";

afterEach(() => vi.unstubAllGlobals());
test("printing details are cached once and reused with the normal Card cache", async () => {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      requests.push(input);
      const id = new URL(input).pathname.split("/").at(-1)!;
      return Response.json(
        id === "tcgp"
          ? { sets: [] }
          : id === "cards"
            ? Object.values(fixtures)
                .filter((c) => c.name.includes("Boss"))
                .map((c) => ({ id: c.id, name: c.name, localId: c.localId }))
            : fixtures[id as keyof typeof fixtures],
      );
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const result = await client.fetchQuery(
    printingsQuery(
      client,
      mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
      "standard",
    ),
  );
  expect(result.cards.map((c) => c.id)).toEqual(["swsh4.5-58", "me01-114"]);
  await client.fetchQuery(
    printingsQuery(
      client,
      mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
      "standard",
    ),
  );
  expect(requests.filter((u) => u.includes("/cards/"))).toHaveLength(2);
  expect(client.getQueryData(["catalog", "card", "me01-114"])).toMatchObject({
    legal: { standard: true },
  });
});

test("detail requests across callers never exceed four concurrent HTTP requests", async () => {
  let active = 0;
  let maximum = 0;
  const release: (() => void)[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      if (input.includes("series/tcgp")) return Response.json({ sets: [] });
      active++;
      maximum = Math.max(maximum, active);
      await new Promise<void>((resolve) => release.push(resolve));
      active--;
      return Response.json(fixtures["me01-114"]);
    }),
  );
  const client = createCatalogClient();
  let complete = false;
  const work = Promise.all(
    Array.from({ length: 12 }, (_, i) => client.getCard(String(i))),
  ).then(() => {
    complete = true;
  });
  while (!complete) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    release.splice(0).forEach((resolve) => resolve());
  }
  await work;
  expect(maximum).toBe(4);
});

test("a printing already legal in the requested Format never fetches reprints", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const client = new QueryClient();
  const card = mapCatalogCard({ ...fixtures["me01-114"], category: "Trainer" });
  const result = await client.fetchQuery(
    printingsQuery(client, card, "standard"),
  );
  expect(result.incomplete).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
});
test("stops detail hydration after finding a legal printing and tolerates unrelated failures", async () => {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const id = new URL(input).pathname.split("/").at(-1)!;
      requests.push(id);
      if (id === "tcgp") return Response.json({ sets: [] });
      if (id === "cards")
        return Response.json(
          Array.from({ length: 10 }, (_, i) => ({
            id: `set-${i}`,
            localId: String(i),
            name: "Test",
          })),
        );
      if (id === "set-0") return new Response("offline", { status: 503 });
      return Response.json({ ...fixtures["me01-114"], id, name: "Test" });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const card = {
    ...mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
    id: "old",
    name: "Test",
  };
  client.setQueryData(["catalog", "card", "old"], card);
  const result = await client.fetchQuery(
    printingsQuery(client, card, "standard"),
  );
  expect(result.incomplete).toBe(false);
  expect(requests.filter((id) => id.startsWith("set-"))).toHaveLength(4);
});

test("printing query keys normalize mapped Card Names", () => {
  const client = new QueryClient();
  const card = mapCatalogCard({
    ...fixtures["swsh4.5-58"],
    category: "Trainer",
  });
  expect(
    printingsQuery(
      client,
      { ...card, name: "  Boss’s Orders (Lysandre) " },
      "standard",
    ).queryKey,
  ).toEqual(
    printingsQuery(client, { ...card, name: "Boss's Orders" }, "standard")
      .queryKey,
  );
});

test("an old Switch tries the newest printing in its first detail batch", async () => {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const id = new URL(input).pathname.split("/").at(-1)!;
      requests.push(id);
      if (id === "tcgp") return Response.json({ sets: [] });
      if (id === "cards")
        return Response.json(
          Array.from({ length: 12 }, (_, i) => ({
            id: `switch-${i}`,
            name: "Switch",
            localId: String(i),
          })),
        );
      return Response.json({
        ...fixtures["me01-114"],
        id,
        name: "Switch",
        legal: { standard: id === "switch-11" },
      });
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const old = {
    ...mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
    id: "old-switch",
    name: "Switch",
  };
  client.setQueryData(["catalog", "card", old.id], old);
  await client.fetchQuery(printingsQuery(client, old, "standard"));
  expect(requests.filter((id) => id.startsWith("switch-"))).toEqual([
    "switch-11",
    "switch-10",
    "switch-9",
    "switch-8",
  ]);
});
