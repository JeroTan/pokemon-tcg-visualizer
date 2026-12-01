import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import fixtures from "@/features/catalog/fixtures/legality-cards.json";
import pocket from "@/features/catalog/fixtures/pocket-series.json";
import { mapCatalogCard } from "@/features/catalog/catalog-client";
import { DeckEditor } from "./deck-editor";
import { createDeckStore } from "./deck-store";
import CardPage from "@/features/catalog/card-page";

const ash = { id: "ash", name: "Ash", createdAt: 1 };
afterEach(() => vi.unstubAllGlobals());
function serve() {
  let refreshed = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      if (url.pathname.endsWith("/series/tcgp")) return Response.json(pocket);
      const id = decodeURIComponent(url.pathname.split("/").at(-1)!);
      if (id === "cards") {
        const name = url.searchParams.get("name")!;
        return Response.json(
          Object.values(fixtures)
            .filter((c) =>
              name.toLowerCase().includes("orders")
                ? c.name.toLowerCase().includes("orders")
                : !c.name.toLowerCase().includes("orders"),
            )
            .map((c) => ({ id: c.id, name: c.name, localId: c.localId })),
        );
      }
      const card = fixtures[id as keyof typeof fixtures];
      return Response.json(
        refreshed
          ? {
              ...card,
              updated: "2026-12-01",
              legal: { standard: true, expanded: true },
            }
          : card,
      );
    }),
  );
  return () => {
    refreshed = true;
  };
}
function client() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
}

test("Deck checks accept old Boss's Orders, reject a G-only Card, re-check a Format switch, and refresh saved snapshots", async () => {
  const refresh = serve();
  const store = createDeckStore(`legality-ui-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Legality",
    format: "standard",
  });
  const old = mapCatalogCard({
    ...fixtures["swsh4.5-58"],
    category: "Trainer",
  });
  const rotated = mapCatalogCard({
    ...fixtures["sv01-081"],
    category: "Pokemon",
  });
  await store.addCard(deck.id, old);
  await store.addCard(deck.id, rotated);
  render(
    <QueryClientProvider client={client()}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={<DeckEditor active={ash} store={store} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Legality" });
  await user.click(screen.getByRole("button", { name: "Show summary" }));
  const status = screen.getByRole("region", { name: "Deck checks" });
  await waitFor(() =>
    expect(status).toHaveTextContent(`L1/L2: ${rotated.name}`),
  );
  expect(status).not.toHaveTextContent("L1/L2: Boss's Orders");
  expect(
    within(status).getByRole("link", { name: "Go to sv01-081" }),
  ).toBeVisible();
  await user.click(screen.getByRole("combobox", { name: /^Format/ }));
  await user.click(screen.getByRole("option", { name: "Expanded" }));
  await waitFor(() =>
    expect(status).toHaveTextContent("No Format legality violations."),
  );
  await user.click(screen.getByRole("combobox", { name: /^Format/ }));
  await user.click(screen.getByRole("option", { name: "Standard" }));
  await waitFor(() =>
    expect(status).toHaveTextContent(`L1/L2: ${rotated.name}`),
  );
  refresh();
  await user.click(screen.getByRole("button", { name: "Refresh card data" }));
  await waitFor(async () =>
    expect(
      (await store.getDeck(ash.id, deck.id))?.entries[1].snapshot,
    ).toMatchObject({ updated: "2026-12-01", legal: { standard: true } }),
  );
  await waitFor(() =>
    expect(status).toHaveTextContent("No Format legality violations."),
  );
  expect(screen.getByText(/Standard 2026 rotation/)).toHaveTextContent(
    "Card data updated 2026-12-01",
  );
});

test("Card page keeps the badge design and explains Standard legality via a reprint", async () => {
  serve();
  render(
    <QueryClientProvider client={client()}>
      <MemoryRouter initialEntries={["/cards/card/swsh4.5-58"]}>
        <Routes>
          <Route
            path="/cards/card/:id"
            element={<CardPage profileId="ash" />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Standard: Legal via me01-114")).toBeVisible();
  expect(screen.getByText(/Legal via reprint:/)).toBeVisible();
});

test("offline Deck checks keep Construction accurate and don't announce provisional legality violations", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("offline", { status: 503 })),
  );
  const store = createDeckStore(`offline-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Offline",
    format: "standard",
  });
  await store.addCard(
    deck.id,
    mapCatalogCard({ ...fixtures["sv01-081"], category: "Pokemon" }),
  );
  render(
    <QueryClientProvider client={client()}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={<DeckEditor active={ash} store={store} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("CHECKS INCOMPLETE")).toHaveClass(
    "bg-bg-subtle",
  );
  const live = screen.getByRole("status", { name: "Deck check updates" });
  await waitFor(() =>
    expect(live).toHaveTextContent(
      "Deck checks: Construction: You have 1 card.",
    ),
  );
  expect(live).toHaveTextContent(
    "Format legality: Couldn’t check Miraidon ex.",
  );
  expect(live).not.toHaveTextContent("L1/L2:");
  await userEvent.click(screen.getByRole("button", { name: "Show summary" }));
  const checks = screen.getByRole("region", { name: "Deck checks" });
  expect(checks).toHaveTextContent("Couldn’t check Miraidon ex");
  expect(checks).not.toHaveTextContent("L1/L2:");
});

test("one failed Card Name lookup leaves other Card Names checked", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const id = new URL(input).pathname.split("/").at(-1)!;
      if (id === "tcgp") return Response.json({ sets: [] });
      if (id === "swsh4.5-58") return new Response("offline", { status: 503 });
      if (id === "cards") return Response.json([]);
      return Response.json(fixtures["sv01-081"]);
    }),
  );
  const store = createDeckStore(`partial-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Partial",
    format: "standard",
  });
  await store.addCard(
    deck.id,
    mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
  );
  await store.addCard(
    deck.id,
    mapCatalogCard({ ...fixtures["sv01-081"], category: "Pokemon" }),
  );
  render(
    <QueryClientProvider client={client()}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={<DeckEditor active={ash} store={store} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText("CHECKS INCOMPLETE");
  await userEvent.click(screen.getByRole("button", { name: "Show summary" }));
  const checks = screen.getByRole("region", { name: "Deck checks" });
  await waitFor(() => expect(checks).toHaveTextContent("L1/L2: Miraidon ex"));
  expect(checks).toHaveTextContent("Couldn’t check Boss's Orders");
  expect(checks).not.toHaveTextContent("L1/L2: Boss's Orders");
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Deck check updates" }),
    ).toHaveTextContent(
      "Deck checks: Construction: You have 2 cards. Add 58 cards to reach 60. Format legality: L1/L2: Miraidon ex is not legal in Standard (2026 rotation, effective 2026-04-10). No legal printing of this exact Pokémon was found. Illegal printings: sv01-081. Couldn’t check Boss's Orders.",
    ),
  );
});

test("Card page announces offline reprint errors and uses an accessible retry Button", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("offline", { status: 503 })),
  );
  const cache = client();
  cache.setDefaultOptions({ queries: { retry: false, staleTime: Infinity } });
  cache.setQueryData(
    ["catalog", "card", "swsh4.5-58"],
    mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
  );
  render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={["/cards/card/swsh4.5-58"]}>
        <Routes>
          <Route
            path="/cards/card/:id"
            element={<CardPage profileId="ash" />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByText("Standard: Checking…")).toBeVisible();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Reprint data could not be checked",
  );
  expect(screen.getByText("Standard: Unknown")).toBeVisible();
  expect(screen.getByText("Expanded: Legal")).toBeVisible();
  expect(screen.getByRole("button", { name: "Try again" })).toHaveAttribute(
    "type",
    "button",
  );
  expect(screen.getByRole("button", { name: "Try again" })).toHaveClass(
    "min-h-11",
  );
});

test("Card page shows the local Expanded ban without requesting reprint evidence", async () => {
  const { expandedBannedCards } = await import("./expanded-bans");
  const fetcher = vi.fn(async () => new Response("offline", { status: 503 }));
  vi.stubGlobal("fetch", fetcher);
  const cache = client();
  cache.setDefaultOptions({ queries: { retry: false, staleTime: Infinity } });
  cache.setQueryData(
    ["catalog", "card", "bw5-62"],
    expandedBannedCards.find((c) => c.id === "bw5-62"),
  );
  render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={["/cards/card/bw5-62"]}>
        <Routes>
          <Route
            path="/cards/card/:id"
            element={<CardPage profileId="ash" />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByText("Expanded: Banned (L4)")).toBeVisible();
});

test("cached reprint results remain provisional while their refresh is pending", async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      if (input.includes("series/tcgp")) return Response.json({ sets: [] });
      await pending;
      return Response.json([]);
    }),
  );
  const cache = client();
  const old = mapCatalogCard({
    ...fixtures["swsh4.5-58"],
    category: "Trainer",
  });
  const current = mapCatalogCard({
    ...fixtures["me01-114"],
    category: "Trainer",
  });
  cache.setDefaultOptions({ queries: { retry: false, gcTime: Infinity } });
  const { printingsQuery } = await import("@/features/catalog/catalog-queries");
  cache.setQueryData(["catalog", "card", old.id], old);
  cache.setQueryData(
    printingsQuery(cache, old, "standard").queryKey,
    { cards: [old, current], incomplete: false },
    { updatedAt: 1 },
  );
  const store = createDeckStore(`pending-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Pending",
    format: "standard",
  });
  await store.addCard(deck.id, old);
  render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={<DeckEditor active={ash} store={store} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  try {
    expect(await screen.findByText("CHECKING…")).toHaveClass("bg-bg-subtle");
  } finally {
    release();
  }
});

test("Card page retry shows only Checking until a failed retry restores the error", async () => {
  const cache = client();
  cache.setDefaultOptions({
    queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
  });
  const old = mapCatalogCard({
    ...fixtures["swsh4.5-58"],
    category: "Trainer",
  });
  const { printingsQuery } = await import("@/features/catalog/catalog-queries");
  cache.setQueryData(["catalog", "card", old.id], old);
  cache.setQueryData(printingsQuery(cache, old, "standard").queryKey, {
    cards: [old],
    incomplete: true,
  });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      await pending;
      return new Response("offline", { status: 503 });
    }),
  );
  render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={["/cards/card/swsh4.5-58"]}>
        <Routes>
          <Route
            path="/cards/card/:id"
            element={<CardPage profileId="ash" />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Reprint data could not be checked.",
  );
  try {
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Standard: Checking…")).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  } finally {
    release();
  }
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Reprint data could not be checked.",
  );
  expect(screen.getByText("Standard: Unknown")).toBeVisible();
  expect(screen.queryByText("Standard: Checking…")).toBeNull();
});
