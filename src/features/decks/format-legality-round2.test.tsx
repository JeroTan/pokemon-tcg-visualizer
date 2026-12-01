import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, test, vi } from "vitest";
import type { Card } from "@/domain/card";
import { printingsQuery } from "@/features/catalog/catalog-queries";
import { useFormatLegality } from "./use-format-legality";
import { cardLegality } from "./validate-legality";

const card = (id: string, hp?: number): Card => ({
  id,
  name: "Same Pokémon",
  number: id,
  setId: "set",
  setName: "Set",
  category: "Pokémon",
  hp,
  types: [],
  attacks: [{ name: "Hit", cost: [], damage: 10 }],
  abilities: [],
  legal: { standard: false },
});
const entry = (snapshot: Card) => ({ cardId: snapshot.id, qty: 1, snapshot });
const cache = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
    },
  });
function wrapper(client: QueryClient) {
  return function Provider({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}
afterEach(() => vi.unstubAllGlobals());

test("a confirmed same-name Pokémon violation survives a sibling lookup failure", async () => {
  const client = cache();
  const confirmed = card("confirmed", 60);
  const failed = card("failed", 70);
  client.setQueryData(printingsQuery(client, confirmed, "standard").queryKey, {
    cards: [confirmed],
    incomplete: false,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("offline", { status: 503 })),
  );
  const { result } = renderHook(
    () => useFormatLegality([entry(confirmed), entry(failed)], "standard"),
    { wrapper: wrapper(client) },
  );
  await waitFor(() => expect(result.current.error).toBe(true));
  expect(result.current.violations).toMatchObject([{ cardIds: ["confirmed"] }]);
  expect(result.current.incompleteNames).toEqual(["Same Pokémon"]);
});

test("fresh cached printing HP overrides a legacy Deck snapshot during reprint matching", () => {
  const client = cache();
  const legacy = card("old");
  const fresh = card("old", 60);
  const reprint = { ...card("new", 60), legal: { standard: true } };
  client.setQueryData(printingsQuery(client, legacy, "standard").queryKey, {
    cards: [fresh, reprint],
    incomplete: false,
  });
  const { result } = renderHook(
    () => useFormatLegality([entry(legacy)], "standard"),
    { wrapper: wrapper(client) },
  );
  expect(result.current.pending).toBe(false);
  expect(result.current.error).toBe(false);
  expect(result.current.violations).toEqual([]);
  expect(
    cardLegality(legacy, "standard", result.current.printings, []),
  ).toEqual({ legal: true, via: "new" });
});

test("an active retry is pending without retaining the old incomplete state", async () => {
  const client = cache();
  const old = card("old", 60);
  client.setQueryData(["catalog", "card", "old"], old);
  client.setQueryData(printingsQuery(client, old, "standard").queryKey, {
    cards: [old],
    incomplete: true,
  });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      await pending;
      return new Response("offline", { status: 503 });
    }),
  );
  const { result } = renderHook(
    () => useFormatLegality([entry(old)], "standard"),
    { wrapper: wrapper(client) },
  );
  expect(result.current.error).toBe(true);
  let retry!: ReturnType<typeof result.current.retry>;
  try {
    act(() => {
      retry = result.current.retry();
    });
    await waitFor(() => expect(result.current.pending).toBe(true));
    expect(result.current.error).toBe(false);
    expect(result.current.incompleteNames).toEqual([]);
  } finally {
    await act(async () => {
      release();
      await retry;
    });
  }
  await waitFor(() => expect(result.current.error).toBe(true));
  expect(result.current.pending).toBe(false);
});
