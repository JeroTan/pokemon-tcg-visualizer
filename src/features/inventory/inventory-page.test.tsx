import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, test, vi } from "vitest";
import type { Card } from "@/domain/card";
import { InventoryPage } from "./inventory-page";
import { createInventoryStore } from "./inventory-store";
import { card } from "./fixture";

const fireMon: Card = {
  ...card,
  id: "s1-1",
  name: "Charizard",
  setId: "s1",
  setName: "Set One",
  category: "Pokémon",
  types: ["Fire"],
  number: "1",
};
const waterMon: Card = {
  ...card,
  id: "s1-2",
  name: "Blastoise",
  setId: "s1",
  setName: "Set One",
  category: "Pokémon",
  types: ["Water"],
  number: "2",
};
const trainer: Card = {
  ...card,
  id: "s2-1",
  name: "Professor Research",
  setId: "s2",
  setName: "Set Two",
  category: "Trainer",
  types: [],
  trainerCategory: "Supporter",
  number: "1",
};

async function renderInventory(
  profileId: string,
  store: ReturnType<typeof createInventoryStore>,
  url = "/inventory",
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <InventoryPage profileId={profileId} store={store} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

test("lists only owned Cards with OWNED · N, full colour, and totals of Cards and printings", async () => {
  const store = createInventoryStore(`inv-page-${crypto.randomUUID()}`);
  await store.setOwned("ash", fireMon, 2);
  await store.setOwned("ash", waterMon, 1);
  await store.setOwned("misty", trainer, 5);
  const fetchSpy = vi.spyOn(globalThis, "fetch");
  const { container } = await renderInventory("ash", store);
  expect(await screen.findByText("Charizard")).toBeVisible();
  expect(screen.getByText("Blastoise")).toBeVisible();
  expect(screen.queryByText("Professor Research")).toBeNull();
  // totals: sum of Owned Quantities + number of entries
  expect(screen.getAllByRole("status")[0]).toHaveTextContent(
    "3 Cards · 2 printings",
  );
  expect(screen.getByText("OWNED · 2")).toBeVisible();
  expect(screen.getByText("OWNED · 1")).toBeVisible();
  // owned Cards are never greyed out on this screen
  expect(container.querySelector(".card-image-not-owned")).toBeNull();
  // Inventory works offline: no TCGdex calls
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("filtering narrows the Inventory locally from the URL over stored snapshots", async () => {
  const store = createInventoryStore(`inv-filter-${crypto.randomUUID()}`);
  await store.setOwned("ash", fireMon, 2);
  await store.setOwned("ash", waterMon, 1);
  await store.setOwned("ash", trainer, 1);
  const fetchSpy = vi.spyOn(globalThis, "fetch");

  // Card Name search, filter state in the URL
  const name = await renderInventory("ash", store, "/inventory?name=blast");
  expect(await screen.findByText("Blastoise")).toBeVisible();
  expect(screen.queryByText("Charizard")).toBeNull();
  expect(screen.queryByText("Professor Research")).toBeNull();
  name.unmount();

  // Card Category
  const category = await renderInventory(
    "ash",
    store,
    "/inventory?category=Trainer",
  );
  expect(await screen.findByText("Professor Research")).toBeVisible();
  expect(screen.queryByText("Charizard")).toBeNull();
  category.unmount();

  // Pokémon Type
  const type = await renderInventory("ash", store, "/inventory?type=Water");
  expect(await screen.findByText("Blastoise")).toBeVisible();
  expect(screen.queryByText("Charizard")).toBeNull();
  type.unmount();

  // Set
  const set = await renderInventory("ash", store, "/inventory?set=s2");
  expect(await screen.findByText("Professor Research")).toBeVisible();
  expect(screen.queryByText("Charizard")).toBeNull();
  set.unmount();

  // live filtering through the shared filter bar updates the URL + grid, no network
  await renderInventory("ash", store);
  expect(await screen.findByText("Charizard")).toBeVisible();
  await userEvent.type(screen.getByRole("searchbox"), "Blastoise");
  await waitFor(() => expect(screen.queryByText("Charizard")).toBeNull());
  expect(screen.getByText("Blastoise")).toBeVisible();
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("empty Inventory explains itself and links to All Cards", async () => {
  const store = createInventoryStore(`inv-empty-${crypto.randomUUID()}`);
  await renderInventory("ash", store);
  expect(
    await screen.findByRole("heading", { name: "Your Inventory is empty" }),
  ).toBeVisible();
  const action = screen.getByRole("link", { name: "Browse All Cards" });
  expect(action).toHaveAttribute("href", "/cards");
  expect(screen.getAllByRole("status")[0]).toHaveTextContent(
    "0 Cards · 0 printings",
  );
});

test("Switching Profile shows that Profile's Inventory immediately", async () => {
  const store = createInventoryStore(`inv-switch-${crypto.randomUUID()}`);
  await store.setOwned("ash", fireMon, 2);
  await store.setOwned("misty", trainer, 3);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const app = (profileId: string) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/inventory"]}>
        <InventoryPage profileId={profileId} store={store} />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(app("ash"));
  expect(await screen.findByText("Charizard")).toBeVisible();
  expect(screen.getAllByRole("status")[0]).toHaveTextContent(
    "2 Cards · 1 printing",
  );
  // switch Active Profile: that Profile's own Inventory replaces it immediately
  view.rerender(app("misty"));
  expect(await screen.findByText("Professor Research")).toBeVisible();
  await waitFor(() => expect(screen.queryByText("Charizard")).toBeNull());
  expect(screen.getAllByRole("status")[0]).toHaveTextContent(
    "3 Cards · 1 printing",
  );
  expect(screen.getByText("OWNED · 3")).toBeVisible();
});

test("tiles open the Card page marked as coming from Inventory", async () => {
  const store = createInventoryStore(`inv-open-${crypto.randomUUID()}`);
  await store.setOwned("ash", fireMon, 2);
  await renderInventory("ash", store);
  const tile = await screen.findByRole("link", { name: /Charizard/ });
  expect(tile).toHaveAttribute(
    "href",
    `/cards/card/${encodeURIComponent(fireMon.id)}?from=inventory`,
  );
});
