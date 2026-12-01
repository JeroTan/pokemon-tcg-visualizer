import { useLocation } from "react-router-dom";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export function CardBreadcrumbs({
  setId,
  setName,
  cardName,
}: {
  setId: string;
  setName: string;
  cardName: string;
}) {
  const setUrl = `/cards?${new URLSearchParams({ set: setId })}`;
  const location = useLocation();
  // Coming from Inventory re-roots the trail; All Cards stays unchanged.
  const query = new URLSearchParams(location.search);
  const state = location.state as {
    inventoryOrigin?: boolean;
    from?: string;
  } | null;
  const fromInventory =
    query.get("from") === "inventory" ||
    query.get("origin") === "inventory" ||
    state?.inventoryOrigin === true ||
    state?.from === "inventory";
  const rootLabel = fromInventory ? "Inventory" : "All Cards";
  const rootTo = fromInventory ? "/inventory" : "/cards";
  return (
    <Breadcrumbs
      items={[
        { label: rootLabel, to: rootTo },
        { label: setName, to: setUrl },
        { label: cardName },
      ]}
      // On mobile the Inventory-origin trail steps back to Inventory.
      mobileBack={
        fromInventory ? { label: rootLabel, to: rootTo } : undefined
      }
    />
  );
}
