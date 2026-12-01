import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
function render(
  view: ReactNode,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return renderView(view, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) =>
      Response.json(input.includes("series/tcgp") ? { sets: [] } : []),
    ),
  );
});
import {
  render as renderView,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DecksPage } from "./decks-page";
import { createDeckStore } from "./deck-store";

const ash = { id: "ash", name: "Ash", createdAt: 1 };

test("renames a Deck, confirms deletion with Cancel focused, and restores it with Undo", async () => {
  const user = userEvent.setup();
  const store = createDeckStore(`page-${crypto.randomUUID()}`);
  await store.createDeck(ash.id, { name: "Lugia", format: "standard" });
  render(
    <MemoryRouter>
      <DecksPage active={ash} store={store} />
    </MemoryRouter>,
  );
  await user.click(
    await screen.findByRole("button", { name: "Actions for Lugia" }),
  );
  await user.click(screen.getByRole("button", { name: "Rename" }));
  const input = screen.getByRole("textbox", { name: "Deck name (required)" });
  await user.clear(input);
  await user.type(input, "Lugia Box");
  await user.click(screen.getByRole("button", { name: "Save name" }));
  await screen.findByRole("link", { name: /Lugia Box/ });
  await user.click(
    screen.getByRole("button", { name: "Actions for Lugia Box" }),
  );
  await user.click(screen.getByRole("button", { name: "Delete" }));
  const confirm = screen.getByRole("dialog", {
    name: "Delete deck 'Lugia Box'?",
  });
  expect(within(confirm).getByRole("button", { name: "Cancel" })).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(await store.listDecks(ash.id)).toHaveLength(1);
  await user.click(
    screen.getByRole("button", { name: "Actions for Lugia Box" }),
  );
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Delete deck",
    }),
  );
  expect(await screen.findByText("No decks yet")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  await screen.findByRole("link", { name: /Lugia Box/ });
  await waitFor(async () =>
    expect(await store.listDecks(ash.id)).toHaveLength(1),
  );
});

test("Deck tiles show their Construction status", async () => {
  const store = createDeckStore(`page-${crypto.randomUUID()}`);
  await store.createDeck(ash.id, { name: "Draft Deck", format: "standard" });
  const valid = await store.createDeck(ash.id, {
    name: "Valid Deck",
    format: "standard",
  });
  await store.addCard(valid.id, {
    id: "pikachu",
    name: "Pikachu",
    category: "Pokemon",
    legal: { standard: true, expanded: true },
    stage: "Basic",
    setId: "sv01",
    localId: "1",
  });
  await store.addCard(
    valid.id,
    {
      id: "fire",
      name: "Fire Energy",
      category: "Energy",
      energyType: "Normal",
      legal: { standard: true, expanded: true },
      setId: "sv01",
      localId: "2",
    },
    59,
  );
  render(
    <MemoryRouter>
      <DecksPage active={ash} store={store} />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /Draft Deck/ }),
  ).toHaveTextContent("DRAFT · 2");
  await waitFor(() =>
    expect(screen.getByRole("link", { name: /Valid Deck/ })).toHaveTextContent(
      "VALID",
    ),
  );
});

afterEach(() => vi.unstubAllGlobals());

test("Deck tiles defer reprint requests until the Deck is opened", async () => {
  const store = createDeckStore(`defer-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Rotated",
    format: "standard",
  });
  await store.addCard(deck.id, {
    id: "old",
    name: "N",
    category: "Trainer",
    setId: "bw",
    localId: "1",
    legal: { standard: false },
  });
  render(
    <MemoryRouter>
      <DecksPage active={ash} store={store} />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /Rotated/ }),
  ).toHaveTextContent("OPEN TO CHECK");
  expect(fetch).not.toHaveBeenCalled();
});

test("Deck tiles read editor-cached reprint evidence without fetching", async () => {
  const { DeckEditor } = await import("./deck-editor");
  const { Routes, Route } = await import("react-router-dom");
  const { mapCatalogCard } = await import("@/features/catalog/catalog-client");
  const fixtures = (
    await import("@/features/catalog/fixtures/legality-cards.json")
  ).default;
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const store = createDeckStore(`cached-tile-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Reprinted",
    format: "standard",
  });
  await store.addCard(
    deck.id,
    mapCatalogCard({ ...fixtures["swsh4.5-58"], category: "Trainer" }),
  );
  await store.addCard(deck.id, {
    id: "basic",
    name: "Basic Pokémon",
    category: "Pokemon",
    stage: "Basic",
    setId: "set",
    localId: "1",
    legal: { standard: true },
  });
  await store.addCard(
    deck.id,
    {
      id: "energy",
      name: "Fire Energy",
      category: "Energy",
      energyType: "Normal",
      setId: "set",
      localId: "2",
      legal: { standard: true },
    },
    58,
  );
  const tiles = () => (
    <MemoryRouter>
      <DecksPage active={ash} store={store} />
    </MemoryRouter>
  );
  const initial = render(tiles(), client);
  const badge = await screen.findByRole("img", {
    name: "Format legality not checked yet. Open the Deck to check.",
  });
  expect(badge).toHaveTextContent("OPEN TO CHECK");
  expect(badge).toHaveClass("bg-bg-subtle");
  expect(fetch).not.toHaveBeenCalled();
  initial.unmount();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const id = new URL(input).pathname.split("/").at(-1)!;
      return Response.json(
        id === "tcgp"
          ? { sets: [] }
          : id === "cards"
            ? [{ id: "me01-114", name: "Boss's Orders", localId: "114" }]
            : fixtures[id as keyof typeof fixtures],
      );
    }),
  );
  const editor = render(
    <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
      <Routes>
        <Route
          path="/decks/:deckId"
          element={<DeckEditor active={ash} store={store} />}
        />
      </Routes>
    </MemoryRouter>,
    client,
  );
  expect(await screen.findByText("VALID")).toBeVisible();
  editor.unmount();
  vi.mocked(fetch).mockClear();
  const resolved = render(tiles(), client);
  expect(
    await screen.findByRole("link", { name: /Reprinted/ }),
  ).toHaveTextContent("VALID");
  expect(fetch).not.toHaveBeenCalled();
  resolved.unmount();
  const old = mapCatalogCard({
    ...fixtures["swsh4.5-58"],
    category: "Trainer",
  });
  const { printingsQuery } = await import("@/features/catalog/catalog-queries");
  client.setQueryData(printingsQuery(client, old, "standard").queryKey, {
    cards: [old],
    incomplete: false,
  });
  render(tiles(), client);
  expect(
    await screen.findByRole("link", { name: /Reprinted/ }),
  ).toHaveTextContent("DRAFT · 1");
  expect(fetch).not.toHaveBeenCalled();
});
