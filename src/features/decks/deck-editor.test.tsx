import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test } from "vitest";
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
  expect(
    screen.getByText("Removed Boss's Orders, swsh2 154 from this Deck."),
  ).toHaveAttribute("aria-live", "polite");
  expect(
    screen.getByRole("heading", { name: "Cards in this Deck" }),
  ).toHaveFocus();
  view.unmount();
  render(<View />);
  expect(await screen.findByText("1/60")).toBeVisible();
  expect(screen.getByRole("spinbutton")).toHaveValue(1);
});
