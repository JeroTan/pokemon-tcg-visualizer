import type { ComponentProps } from "react";
import { useQueries } from "@tanstack/react-query";
import {
  inventoryStore,
  type InventoryStore,
} from "@/features/inventory/inventory-store";
import { Button } from "@/components/ui/button";
import type { CardSummary } from "@/domain/card";
import { CardGrid } from "./card-grid";

/** Read ownership once per server page, independently of mounted virtual rows. */
export function OwnedCardGrid({
  profileId,
  pages,
  store = inventoryStore,
  ...grid
}: Omit<ComponentProps<typeof CardGrid>, "ownedQuantities"> & {
  profileId: string;
  pages: { cards: CardSummary[] }[];
  store?: InventoryStore;
}) {
  const ownership = useQueries({
    queries: pages.map((page) => {
      const ids = page.cards.map((card) => card.id);
      return {
        queryKey: ["inventory", profileId, "page", ids],
        queryFn: () => store.ownedMap(profileId, ids),
        staleTime: 0,
      };
    }),
  });
  const ownedQuantities = Object.assign(
    {},
    ...ownership.map((page) => page.data ?? {}),
  ) as Record<string, number>;
  return (
    <>
      {ownership.some((page) => page.isError) && (
        <div className="panel mt-4 bg-danger-soft" role="alert">
          Ownership could not be loaded.{" "}
          <Button
            onClick={() =>
              ownership.forEach((page) => {
                if (page.isError) void page.refetch();
              })
            }
          >
            Try again
          </Button>
        </div>
      )}
      <CardGrid {...grid} ownedQuantities={ownedQuantities} />
    </>
  );
}
