import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, test } from "vitest";
import { CardOwnershipImage } from "./card-ownership-image";
import { createInventoryStore } from "./inventory-store";
import { card } from "./fixture";

test("Show in colour is a keyboard toggle, leaves ownership unchanged and resets on leave or Profile change", async () => {
  const store = createInventoryStore(`view-${crypto.randomUUID()}`);
  const user = userEvent.setup();
  const client = new QueryClient();
  const page = (profileId: string) => (
    <QueryClientProvider client={client}>
      <CardOwnershipImage profileId={profileId} card={card} store={store} />
    </QueryClientProvider>
  );
  const view = render(page("ash"));
  const toggle = await screen.findByRole("button", { name: "Show in colour" });
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("img")).toHaveClass("card-image-not-owned");
  toggle.focus();
  await user.keyboard(" ");
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("img")).not.toHaveClass("card-image-not-owned");
  expect(await store.listOwned("ash")).toEqual([]);
  view.rerender(page("misty"));
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Show in colour" }),
    ).toHaveAttribute("aria-pressed", "false"),
  );
  view.unmount();
  render(page("ash"));
  expect(
    await screen.findByRole("button", { name: "Show in colour" }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("owned Cards always show full colour and have no view-mode toggle", async () => {
  const store = createInventoryStore(`owned-view-${crypto.randomUUID()}`);
  await store.setOwned("ash", card, 2);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CardOwnershipImage profileId="ash" card={card} store={store} />
    </QueryClientProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("ownership-image")).not.toHaveAttribute(
      "aria-busy",
      "true",
    ),
  );
  expect(
    screen.queryByRole("button", { name: "Show in colour" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("img")).not.toHaveClass("card-image-not-owned");
});
