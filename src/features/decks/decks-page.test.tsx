import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
function render(view: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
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
  ).toHaveTextContent("CHECKING…");
  expect(fetch).not.toHaveBeenCalled();
});
