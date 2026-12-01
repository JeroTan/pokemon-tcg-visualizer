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
  const status = screen.getByRole("status", { name: "Deck checks" });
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
  await user.click(screen.getByRole("button", { name: "Refresh card data" }));
  expect(await screen.findByText("Card data refreshed.")).toBeVisible();
  refresh();
  await user.click(screen.getByRole("button", { name: "Refresh card data" }));
  await waitFor(async () =>
    expect(
      (await store.getDeck(ash.id, deck.id))?.entries[1].snapshot,
    ).toMatchObject({ updated: "2026-12-01", legal: { standard: true } }),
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
