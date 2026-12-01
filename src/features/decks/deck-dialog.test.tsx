import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { DeckDialog } from "./deck-dialog";
import { createDeckStore } from "./deck-store";

test("create dialog labels and validates names, selects Format, saves and returns focus", async () => {
  const user = userEvent.setup();
  const store = createDeckStore(`dialog-${crypto.randomUUID()}`);
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Create deck</button>
        <DeckDialog
          open={open}
          onOpenChange={setOpen}
          profileId="ash"
          store={store}
          onSaved={() => setOpen(false)}
        />
      </>
    );
  }
  render(<Harness />);
  const trigger = screen.getByRole("button", { name: "Create deck" });
  await user.click(trigger);
  const input = screen.getByRole("textbox", { name: "Deck name (required)" });
  expect(input).toHaveFocus();
  await user.type(input, "   ");
  await user.click(screen.getByRole("button", { name: "Create deck" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Enter a deck name",
  );
  await waitFor(() => expect(input).toHaveFocus());
  await user.clear(input);
  await user.type(input, "A".repeat(61));
  await user.click(screen.getByRole("button", { name: "Create deck" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("60 characters");
  await user.clear(input);
  await user.type(input, "  Lugia Box  ");
  await user.click(screen.getByRole("combobox", { name: "Format" }));
  await user.click(screen.getByRole("option", { name: "Expanded" }));
  await user.click(screen.getByRole("button", { name: "Create deck" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(await store.listDecks("ash")).toMatchObject([
    { name: "Lugia Box", format: "expanded" },
  ]);
  await waitFor(() => expect(trigger).toHaveFocus());
});
