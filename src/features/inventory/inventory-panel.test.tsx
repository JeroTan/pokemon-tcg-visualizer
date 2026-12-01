import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, test } from "vitest";
import { InventoryPanel } from "./inventory-panel";
import { createInventoryStore } from "./inventory-store";
import { card } from "./fixture";

test("I own saves and announces the Owned Quantity, rejects invalid input, and zero removes it", async () => {
  const store = createInventoryStore(`panel-${crypto.randomUUID()}`);
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InventoryPanel profileId="ash" card={card} store={store} />
    </QueryClientProvider>,
  );
  const input = await screen.findByRole("spinbutton", { name: "I own" });
  await waitFor(() => expect(input).toBeEnabled());
  expect(
    screen.getByRole("button", { name: "Decrease Owned Quantity" }),
  ).toBeDisabled();
  await user.clear(input);
  await user.type(input, "2");
  await user.keyboard("{Enter}");
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      "Saved: you own 2 copies of Charizard.",
    ),
  );
  expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  expect((await store.getOwned("ash", card.id))?.qty).toBe(2);
  await user.clear(input);
  await user.type(input, "100");
  await user.keyboard("{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("0 to 99");
  expect((await store.getOwned("ash", card.id))?.qty).toBe(2);
  await user.clear(input);
  await user.type(input, "99");
  await user.keyboard("{Enter}");
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Increase Owned Quantity" }),
    ).toBeDisabled(),
  );
  await user.clear(input);
  await user.type(input, "0");
  await user.keyboard("{Enter}");
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      "Removed Charizard from your Inventory.",
    ),
  );
  expect(await store.listOwned("ash")).toEqual([]);
});
