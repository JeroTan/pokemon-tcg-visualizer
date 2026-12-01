import { QueryClient } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";
import fixtures from "./fixtures/legality-cards.json";
import { printingsQuery } from "./catalog-queries";
import { createCatalogClient } from "./catalog-client";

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
    printingsQuery(client, "Boss's Orders"),
  );
  expect(result.map((c) => c.id)).toEqual(["swsh4.5-58", "me01-114"]);
  await client.fetchQuery(printingsQuery(client, "Boss's Orders"));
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
