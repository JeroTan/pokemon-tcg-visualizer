import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { beforeEach, afterEach, expect, test, vi } from "vitest";
import { DeckEditor } from "./deck-editor";
import { createDeckStore } from "./deck-store";
import { createInventoryStore } from "@/features/inventory/inventory-store";
import { mapCatalogCard } from "@/features/catalog/catalog-client";
import boss from "@/features/catalog/fixtures/boss-detail.json";

const oldBoss = { ...boss, category: "Trainer" as const, image: undefined };
const newBoss = {
  ...oldBoss,
  id: "sv-new-1",
  localId: "1",
  legal: { standard: true, expanded: true },
};
const illegal = { ...oldBoss, id: "old-2", localId: "2", name: "Old Trainer" };
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(480);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      if (url.pathname.endsWith("series/tcgp"))
        return Response.json({ sets: [] });
      if (url.pathname.endsWith("/sets")) return Response.json([boss.set]);
      const id = url.pathname.split("/cards/")[1];
      if (id)
        return Response.json(
          [oldBoss, newBoss, illegal].find((c) => c.id === id),
        );
      const name = url.searchParams.get("name");
      return Response.json(
        name?.startsWith("eq:")
          ? name.includes("Boss")
            ? [newBoss]
            : []
          : [oldBoss, illegal].filter(
              (c) => !name || c.name.toLowerCase().includes(name.toLowerCase()),
            ),
      );
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());
async function openEditor() {
  const db = `panel-${crypto.randomUUID()}`;
  const store = createDeckStore(db);
  const inventory = createInventoryStore(db);
  await inventory.setOwned("ash", mapCatalogCard(oldBoss), 2);
  const deck = await store.createDeck("ash", {
    name: "Panel Deck",
    format: "standard",
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={
              <DeckEditor
                active={{ id: "ash", name: "Ash", createdAt: 1 }}
                store={store}
                inventory={inventory}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Add cards" }));
  return { user, store, deck };
}
test("adds five copies, reports C3 as information, updates ownership and returns focus", async () => {
  const { user, store, deck } = await openEditor();
  const panel = await screen.findByRole("complementary", { name: "Add cards" });
  const search = within(panel).getByRole("searchbox", { name: "Card Name" });
  expect(search).toHaveFocus();
  const row = await within(panel).findByRole("listitem", {
    name: "Boss's Orders, swsh2 154",
  });
  expect(row).toHaveTextContent("OWNED · 2");
  expect(row).toHaveTextContent("In deck: 0");
  for (let i = 1; i <= 5; i++) {
    await user.click(
      within(row).getByRole("button", { name: /Increase quantity/ }),
    );
    await waitFor(() => expect(row).toHaveTextContent(`In deck: ${i}`));
  }
  expect(screen.getByText("5/60")).toBeVisible();
  expect(screen.getByRole("region", { name: "Deck checks" })).toHaveTextContent(
    "The limit is 4",
  );
  expect(screen.getByText("WISHLIST · 3 missing")).toBeVisible();
  expect((await store.getDeck("ash", deck.id))?.entries[0].qty).toBe(5);
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Deck check updates" }),
    ).toHaveTextContent("now 5 in deck"),
  );
  await user.click(
    within(row).getByRole("button", { name: /Decrease quantity/ }),
  );
  await waitFor(() => expect(row).toHaveTextContent("In deck: 4"));
  await user.click(
    within(panel).getByRole("button", { name: "Close Add cards" }),
  );
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Add cards" })).toHaveFocus(),
  );
});

test("searches with shared filters, keeps reprint-legal Cards visible and searches Inventory offline", async () => {
  const { user } = await openEditor();
  const panel = await screen.findByRole("complementary", { name: "Add cards" });
  const rows = () => within(panel).getAllByRole("listitem");
  await waitFor(() => expect(rows()).toHaveLength(2));
  await user.click(
    within(panel).getByRole("button", { name: "Legal in Standard" }),
  );
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(rows()[0]).toHaveTextContent("Boss's Orders");
  await user.click(
    within(panel).getByRole("button", { name: "Legal in Standard" }),
  );
  await user.type(within(panel).getByRole("searchbox"), "Old Trainer");
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(rows()[0]).toHaveTextContent("NOT OWNED");
  await user.click(within(panel).getByRole("button", { name: "Clear search" }));
  await user.click(
    within(panel).getByRole("button", { name: "My Inventory only" }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("offline");
    }),
  );
  await waitFor(() => expect(rows()).toHaveLength(1));
  await user.click(within(panel).getByRole("button", { name: "Filters" }));
  await user.click(within(panel).getByRole("button", { name: "Pokémon" }));
  expect(await within(panel).findByText(/No cards match/)).toBeVisible();
  await user.click(within(panel).getByRole("button", { name: "Trainer" }));
  expect(await within(panel).findByRole("listitem")).toHaveTextContent(
    "OWNED · 2",
  );
  await user.selectOptions(
    within(panel).getByRole("combobox", { name: "Set" }),
    "swsh2",
  );
  expect(within(panel).getByRole("listitem")).toHaveTextContent(
    "Boss's Orders",
  );
});
