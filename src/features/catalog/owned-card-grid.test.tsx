import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, test, vi } from "vitest";
import { OwnedCardGrid } from "./owned-card-grid";
import { createInventoryStore } from "@/features/inventory/inventory-store";
import { card } from "@/features/inventory/fixture";

test("each loaded grid page makes one bulk ownedMap lookup for the Active Profile, never one per tile", async () => {
  const store = createInventoryStore(`grid-${crypto.randomUUID()}`);
  await store.setOwned("ash", card, 2);
  const bulk = vi.spyOn(store, "ownedMap");
  const single = vi.spyOn(store, "getOwned");
  const first = { cards: [card, { ...card, id: "base1-5" }] };
  const second = { cards: [{ ...card, id: "base1-6" }] };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const grid = (profileId: string, pages: (typeof first)[]) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <OwnedCardGrid
          profileId={profileId}
          store={store}
          pages={pages}
          cards={pages.flatMap((page) => page.cards)}
          search=""
          hasNextPage={false}
          fetchNextPage={() => {}}
          onOpen={() => {}}
          onAdd={() => {}}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(grid("ash", [first]));
  await waitFor(() =>
    expect(bulk).toHaveBeenCalledExactlyOnceWith("ash", [card.id, "base1-5"]),
  );
  view.rerender(grid("ash", [first, second]));
  await waitFor(() => expect(bulk).toHaveBeenCalledTimes(2));
  expect(bulk).toHaveBeenLastCalledWith("ash", ["base1-6"]);
  view.rerender(grid("misty", [first, second]));
  await waitFor(() => expect(bulk).toHaveBeenCalledTimes(4));
  expect(bulk).toHaveBeenCalledWith("misty", [card.id, "base1-5"]);
  expect(single).not.toHaveBeenCalled();
});
