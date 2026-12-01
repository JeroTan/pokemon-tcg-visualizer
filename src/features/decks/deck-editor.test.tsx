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
import { render as renderView, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DeckEditor } from "./deck-editor";
import { createDeckStore } from "./deck-store";

const ash = { id: "ash", name: "Ash", createdAt: 1 };
test("opens an empty editor, saves a changed Format and hides it from another Profile", async () => {
  const store = createDeckStore(`editor-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Lugia Box",
    format: "standard",
  });
  function View({ profileId }: { profileId: string }) {
    return (
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={
              <DeckEditor active={{ ...ash, id: profileId }} store={store} />
            }
          />
        </Routes>
      </MemoryRouter>
    );
  }
  const user = userEvent.setup();
  const { rerender } = render(<View profileId="ash" />);
  expect(
    await screen.findByRole("heading", { name: "Lugia Box" }),
  ).toBeVisible();
  expect(screen.getByText("0/60")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Browse All Cards" }),
  ).toHaveAttribute("href", "/cards");
  await user.click(screen.getByRole("button", { name: "Show summary" }));
  await user.click(screen.getByRole("combobox", { name: /^Format/ }));
  await user.click(screen.getByRole("option", { name: "Expanded" }));
  expect(
    await screen.findByText("Format saved: Expanded."),
  ).toBeInTheDocument();
  expect((await store.getDeck(ash.id, deck.id))?.format).toBe("expanded");
  rerender(<View profileId="misty" />);
  expect(
    await screen.findByRole("heading", { name: "Deck not found" }),
  ).toBeVisible();
  expect(screen.queryByText("Lugia Box")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to Decks" })).toHaveAttribute(
    "href",
    "/decks",
  );
});

test("groups separate printings, edits quantities and restores the summary after reopening", async () => {
  const store = createDeckStore(`editor-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Lugia Box",
    format: "standard",
  });
  const first = {
    id: "swsh2-154",
    name: "Boss's Orders",
    category: "Trainer" as const,
    setId: "swsh2",
    localId: "154",
  };
  await store.addCard(deck.id, first, 4);
  await store.addCard(deck.id, {
    ...first,
    id: "swsh9-132",
    setId: "swsh9",
    localId: "132",
  });
  function View() {
    return (
      <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
        <Routes>
          <Route
            path="/decks/:deckId"
            element={<DeckEditor active={ash} store={store} />}
          />
        </Routes>
      </MemoryRouter>
    );
  }
  const user = userEvent.setup();
  const view = render(<View />);
  expect(await screen.findByText("5/60")).toBeVisible();
  expect(screen.getByRole("heading", { name: "Trainer" })).toBeVisible();
  expect(screen.getAllByRole("spinbutton")).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Show summary" }));
  const quantity = screen.getByRole("spinbutton", {
    name: "Quantity for Boss's Orders, swsh2 154",
  });
  await user.clear(quantity);
  await user.type(quantity, "0{Enter}");
  expect(await screen.findByText("1/60")).toBeVisible();
  expect(screen.getAllByRole("spinbutton")).toHaveLength(1);
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Deck check updates" }),
    ).toHaveTextContent("Removed Boss's Orders, swsh2 154 from this Deck."),
  );
  expect(
    screen.getByRole("heading", { name: "Cards in this Deck" }),
  ).toHaveFocus();
  view.unmount();
  render(<View />);
  expect(await screen.findByText("1/60")).toBeVisible();
  expect(screen.getByRole("spinbutton")).toHaveValue(1);
});

test("saves a Draft, links its violation to the row, and becomes VALID after fixing the quantity", async () => {
  const store = createDeckStore(`editor-${crypto.randomUUID()}`);
  const deck = await store.createDeck(ash.id, {
    name: "Construction checks",
    format: "standard",
  });
  await store.addCard(deck.id, {
    id: "sv01-25",
    name: "Pikachu",
    category: "Pokemon",
    legal: { standard: true, expanded: true },
    stage: "Basic",
    setId: "sv01",
    localId: "25",
  });
  await store.addCard(
    deck.id,
    {
      id: "energy-1",
      name: "Fire Energy",
      category: "Energy",
      energyType: "Normal",
      legal: { standard: true, expanded: true },
      setId: "energy",
      localId: "1",
    },
    58,
  );
  render(
    <MemoryRouter initialEntries={[`/decks/${deck.id}`]}>
      <Routes>
        <Route
          path="/decks/:deckId"
          element={<DeckEditor active={ash} store={store} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText("DRAFT · 1")).toBeVisible();
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Show summary" }));
  expect(screen.getByRole("region", { name: "Deck checks" })).toHaveTextContent(
    "You have 59 cards. Add 1 card to reach 60.",
  );
  await user.click(
    screen.getByRole("link", { name: "Go to Cards in this Deck" }),
  );
  expect(
    screen.getByRole("heading", { name: "Cards in this Deck" }),
  ).toHaveFocus();
  await user.click(
    screen.getByRole("button", {
      name: "Increase quantity for Fire Energy, energy 1",
    }),
  );
  expect(await screen.findByText("VALID")).toBeVisible();
  expect(screen.getByRole("region", { name: "Deck checks" })).toHaveTextContent(
    "No Construction violations.",
  );
  expect((await store.getDeck(ash.id, deck.id))?.entries[1].qty).toBe(59);
});

afterEach(() => vi.unstubAllGlobals());
