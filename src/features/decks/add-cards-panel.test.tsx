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
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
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

test("a paged Catalog opens with summaries, fetches only mounted details and never cascades to page 2", async () => {
  const pages: number[] = [];
  const details: string[] = [];
  const catalog = Array.from({ length: 49 }, (_, index) => ({
    ...oldBoss,
    id: `large-${index}`,
    localId: String(index),
    name: `Card ${index}`,
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);
      if (url.pathname.endsWith("series/tcgp"))
        return Response.json({ sets: [] });
      if (url.pathname.includes("/sets")) return Response.json([]);
      const id = url.pathname.split("/cards/")[1];
      if (id) {
        details.push(id);
        return id === "large-0"
          ? Response.json({}, { status: 503 })
          : Response.json(catalog.find((c) => c.id === id));
      }
      const page = Number(url.searchParams.get("pagination:page"));
      pages.push(page);
      return Response.json(catalog.slice((page - 1) * 48, page * 48));
    }),
  );
  const { user } = await openEditor();
  const panel = await screen.findByRole("complementary", { name: "Add cards" });
  expect(
    await within(panel).findByRole("link", { name: "Card 0" }),
  ).toBeVisible();
  await user.click(within(panel).getByRole("button", { name: "Filters" }));
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(pages).toEqual([1]);
  expect(details.length).toBeLessThan(20);
  expect(
    within(panel).queryByText("Cards could not be loaded."),
  ).not.toBeInTheDocument();
  expect(within(panel).getByRole("link", { name: "Card 1" })).toBeVisible();
});

test("pending and failed reprint checks keep unchecked Cards visible and announce failure", async () => {
  const upstream = fetch;
  let release!: () => void;
  const response = new Promise<Response>((resolve) => {
    release = () => resolve(Response.json({}, { status: 503 }));
  });
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string) =>
      new URL(input).searchParams.get("name")?.startsWith("eq:")
        ? response
        : upstream(input),
    ),
  );
  const { user } = await openEditor();
  const panel = await screen.findByRole("complementary", { name: "Add cards" });
  await waitFor(() =>
    expect(
      within(panel).getAllByRole("button", { name: /Increase quantity/ })[0],
    ).toBeEnabled(),
  );
  await user.click(
    within(panel).getByRole("button", { name: "Legal in Standard" }),
  );
  expect(await within(panel).findByText(/Checking legality/)).toBeVisible();
  expect(within(panel).queryByText(/No cards match/)).not.toBeInTheDocument();
  release();
  expect(await within(panel).findAllByText("Unchecked")).not.toHaveLength(0);
  expect(within(panel).getByRole("link", { name: /Boss/ })).toBeVisible();
  expect(within(panel).queryByText(/No cards match/)).not.toBeInTheDocument();
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Deck check updates" }),
    ).toHaveTextContent(/could not be checked for legality/),
  );
});

test.each([true, false])(
  "a rejected save reports an alert and restores the saved quantity (desktop=%s)",
  async (desktop) => {
    vi.stubGlobal("matchMedia", () => ({
      matches: desktop,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { user, store, deck } = await openEditor();
    const panel = await screen.findByRole(
      desktop ? "complementary" : "dialog",
      { name: "Add cards" },
    );
    const row = await within(panel).findByRole("listitem", {
      name: "Boss's Orders, swsh2 154",
    });
    const plus = within(row).getByRole("button", { name: /Increase quantity/ });
    await waitFor(() => expect(plus).toBeEnabled());
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    await user.click(plus);
    expect(await within(panel).findByRole("alert")).toHaveTextContent(
      "The quantity could not be saved",
    );
    await waitFor(() =>
      expect(within(row).getByRole("spinbutton")).toHaveValue(0),
    );
    expect(row).toHaveTextContent("In deck: 0");
    expect((await store.getDeck("ash", deck.id))?.entries).toEqual([]);
    await user.click(plus);
    await waitFor(() => expect(row).toHaveTextContent("In deck: 1"));
  },
);

test("header toggles closed and search messages do not replay saves or Deck checks", async () => {
  const { user } = await openEditor();
  const panel = await screen.findByRole("complementary", { name: "Add cards" });
  const row = await within(panel).findByRole("listitem", {
    name: "Boss's Orders, swsh2 154",
  });
  const plus = within(row).getByRole("button", { name: /Increase quantity/ });
  await waitFor(() => expect(plus).toBeEnabled());
  await user.click(plus);
  const status = screen.getByRole("status", { name: "Deck check updates" });
  await waitFor(() => expect(status).toHaveTextContent("now 1 in deck"));
  await user.type(within(panel).getByRole("searchbox"), "Old Trainer");
  await waitFor(() => expect(status).toHaveTextContent("1 Cards"));
  expect(status).not.toHaveTextContent(/Added|Deck checks|Missing Copies/);
  await user.click(within(panel).getByRole("button", { name: "Filters" }));
  expect(panel.querySelectorAll("search")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Add cards" }));
  expect(
    screen.queryByRole("complementary", { name: "Add cards" }),
  ).not.toBeInTheDocument();
});
