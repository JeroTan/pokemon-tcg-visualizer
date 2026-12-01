import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  render,
  screen,
  within,
  waitFor,
  fireEvent,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test, vi } from "vitest";
import { card } from "@/features/inventory/fixture";
import { createInventoryStore } from "@/features/inventory/inventory-store";
import { InventoryPanel } from "@/features/inventory/inventory-panel";
import { DecksPage } from "./decks-page";
import { DeckEditor } from "./deck-editor";
import { createDeckStore } from "./deck-store";

const ash = { id: "ash", name: "Ash", createdAt: 1 };
const printing = { ...card, legal: { standard: true, expanded: true } };

test("Draft and Wishlist coexist, with ownership rows and collect links outside Violations", async () => {
  const name = `wishlist-${crypto.randomUUID()}`;
  const store = createDeckStore(name);
  const inventory = createInventoryStore(name);
  const deck = await store.createDeck(ash.id, {
    name: "Wishlist Deck",
    format: "standard",
  });
  await store.addCard(deck.id, printing, 4);
  await inventory.setOwned(ash.id, printing, 2);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={
              <DeckEditor active={ash} store={store} inventory={inventory} />
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Own 2 / 4")).toHaveClass("tabular-nums");
  expect(
    within(screen.getByText("Own 2 / 4").closest("li")!).getByText(
      "2 missing",
      { exact: true },
    ),
  ).toHaveClass("bg-danger-soft");
  expect(screen.getByText("WISHLIST · 2 missing")).toHaveClass("bg-blue-200");
  expect(screen.getByText("DRAFT · 2")).toBeVisible();
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Show summary" }));
  expect(screen.getByText("Missing Copies: 2")).toBeVisible();
  const collect = screen.getByRole("list", { name: "Cards to collect" });
  expect(
    within(collect).getByRole("link", {
      name: /Charizard.*Base Set.*#4.*2 missing/,
    }),
  ).toHaveAttribute("href", "/cards/card/base1-4");
  expect(
    screen.getByRole("status", { name: "Deck checks" }),
  ).not.toHaveTextContent(/missing|wishlist|own/i);
});

test("saving Owned Quantity clears an already mounted editor Wishlist", async () => {
  const name = `wishlist-${crypto.randomUUID()}`;
  const store = createDeckStore(name);
  const inventory = createInventoryStore(name);
  const deck = await store.createDeck(ash.id, {
    name: "Live Wishlist",
    format: "standard",
  });
  await store.addCard(deck.id, printing, 4);
  await inventory.setOwned(ash.id, printing, 2);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <InventoryPanel profileId={ash.id} card={printing} store={inventory} />
        <Routes>
          <Route
            path="/decks/:deckId"
            element={
              <DeckEditor active={ash} store={store} inventory={inventory} />
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText("Own 2 / 4");
  const user = userEvent.setup();
  const input = screen.getByRole("spinbutton", { name: "I own" });
  await user.clear(input);
  await user.type(input, "4{Enter}");
  expect(await screen.findByText("Own 4 / 4")).toBeVisible();
  expect(screen.queryByText(/WISHLIST ·/)).not.toBeInTheDocument();
  expect(screen.getByText("Missing Copies: 0")).toBeVisible();
});

test("Deck tiles derive Wishlist in one bulk lookup without Catalog calls and isolate Profiles", async () => {
  const name = `wishlist-${crypto.randomUUID()}`;
  const store = createDeckStore(name);
  const inventory = createInventoryStore(name);
  for (const [profileId, deckName] of [
    [ash.id, "Ash Deck"],
    [ash.id, "Second Deck"],
    ["misty", "Misty Deck"],
  ]) {
    const deck = await store.createDeck(profileId, {
      name: deckName,
      format: "standard",
    });
    await store.addCard(deck.id, printing, 4);
  }
  await inventory.setOwned(ash.id, printing, 2);
  await inventory.setOwned("misty", printing, 4);
  const lookup = vi.spyOn(inventory, "ownedMap");
  const fetch = vi.spyOn(globalThis, "fetch");
  const client = new QueryClient();
  const view = (profileId: string) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DecksPage
          active={{ ...ash, id: profileId }}
          store={store}
          inventory={inventory}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const { rerender } = render(view(ash.id));
  expect(await screen.findAllByText("WISHLIST · 2 missing")).toHaveLength(2);
  expect(screen.getAllByText("DRAFT · 2")).toHaveLength(2);
  expect(lookup).toHaveBeenCalledTimes(1);
  expect(lookup).toHaveBeenCalledWith(ash.id, [printing.id]);
  expect(fetch).not.toHaveBeenCalled();
  rerender(view("misty"));
  await screen.findByRole("link", { name: /Misty Deck/ });
  await waitFor(() => expect(lookup).toHaveBeenCalledTimes(2));
  expect(screen.queryByText(/WISHLIST ·/)).not.toBeInTheDocument();
  rerender(view(ash.id));
  expect(await screen.findAllByText("WISHLIST · 2 missing")).toHaveLength(2);
  // A write from a different app tab has no access to this QueryClient.
  await inventory.setOwned(ash.id, printing, 4);
  fireEvent.focus(window);
  await waitFor(() =>
    expect(screen.queryAllByText(/WISHLIST ·/)).toHaveLength(0),
  );
  fetch.mockRestore();
});
