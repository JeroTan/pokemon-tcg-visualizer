import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { createDeckStore } from "./deck-store";
import { AddToDeckPanel } from "./add-to-deck-panel";
import type { Card } from "@/domain/card";

const card: Card = {
  id: "swsh2-154",
  name: "Boss's Orders",
  category: "Trainer",
  setId: "swsh2",
  setName: "Rebel Clash",
  number: "154",
  types: [],
  legal: {},
  attacks: [],
  abilities: [],
  effect:
    "Switch 1 of your opponent's Benched Pokémon with their Active Pokémon.",
};
test("adds the chosen quantity only to an Active Profile Deck and resets when the Profile switches", async () => {
  const store = createDeckStore(`add-panel-${crypto.randomUUID()}`);
  const ash = await store.createDeck("ash", {
    name: "Lugia Box",
    format: "standard",
  });
  const misty = await store.createDeck("misty", {
    name: "Water",
    format: "expanded",
  });
  const user = userEvent.setup();
  const view = render(
    <AddToDeckPanel profileId="ash" card={card} store={store} />,
  );
  const select = await screen.findByRole("combobox", { name: "Deck" });
  expect(
    within(select).getByRole("option", { name: /Lugia Box/ }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("option", { name: /Water/ }),
  ).not.toBeInTheDocument();
  const live = screen.getByRole("status", { name: "Deck notification" });
  expect(live).toBeEmptyDOMElement();
  const quantity = screen.getByRole("spinbutton");
  await user.clear(quantity);
  await user.type(quantity, "4");
  await user.tab();
  await user.click(screen.getByRole("button", { name: "Add to deck" }));
  await waitFor(() =>
    expect(live).toHaveTextContent("Added 4 × Boss's Orders to Lugia Box."),
  );
  expect(live).toHaveAttribute("aria-live", "polite");
  expect(screen.getByRole("status", { name: "Deck notification" })).toBe(live);
  expect((await store.getDeck("ash", ash.id))?.entries[0]).toMatchObject({
    qty: 4,
    snapshot: card,
  });
  expect((await store.getDeck("misty", misty.id))?.entries).toEqual([]);
  await user.click(screen.getByRole("button", { name: "Add to deck" }));
  await waitFor(() =>
    expect(live).toHaveTextContent("Added 4 × Boss's Orders to Lugia Box."),
  );
  expect(screen.getByRole("status", { name: "Deck notification" })).toBe(live);
  expect((await store.getDeck("ash", ash.id))?.entries[0].qty).toBe(8);
  view.rerender(<AddToDeckPanel profileId="misty" card={card} store={store} />);
  expect(
    await screen.findByRole("option", { name: /Water/ }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("option", { name: /Lugia Box/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("spinbutton")).toHaveValue(1);
});

test("offers Create deck when none exist and selects the created Deck", async () => {
  const store = createDeckStore(`add-empty-${crypto.randomUUID()}`);
  const user = userEvent.setup();
  render(<AddToDeckPanel profileId="ash" card={card} store={store} />);
  await user.click(await screen.findByRole("button", { name: "Create deck" }));
  const dialog = screen.getByRole("dialog", { name: "Create deck" });
  await user.type(
    within(dialog).getByRole("textbox", { name: "Deck name (required)" }),
    "Lugia Box",
  );
  await user.click(within(dialog).getByRole("button", { name: "Create deck" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(screen.getByRole("combobox", { name: "Deck" })).toHaveValue(
    (await store.listDecks("ash"))[0].id,
  );
  await waitFor(() =>
    expect(screen.getByRole("combobox", { name: "Deck" })).toHaveFocus(),
  );
  await user.click(screen.getByRole("button", { name: "Add to deck" }));
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Deck notification" }),
    ).toHaveTextContent("Added 1 × Boss's Orders to Lugia Box."),
  );
});

test("a Deck deleted after selection reports a failed add without inventing a Deck", async () => {
  const store = createDeckStore(`add-deleted-${crypto.randomUUID()}`);
  const deck = await store.createDeck("ash", {
    name: "Lugia Box",
    format: "standard",
  });
  const user = userEvent.setup();
  render(<AddToDeckPanel profileId="ash" card={card} store={store} />);
  await screen.findByRole("combobox", { name: "Deck" });
  await store.deleteDeck(deck.id);
  await user.click(screen.getByRole("button", { name: "Add to deck" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "The Card could not be added.",
  );
  expect(await store.listDecks("ash")).toEqual([]);
  expect(screen.queryByText(/Added 1/)).not.toBeInTheDocument();
});
