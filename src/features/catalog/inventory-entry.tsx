import { Navigate, useLocation } from "react-router-dom";
import { PlaceholderPage } from "@/features/shell/placeholder-page";

/** Bare Inventory now means owned Cards; legacy catalog links retain their filters. */
export function InventoryEntry() {
  const { pathname, search } = useLocation();
  if (pathname !== "/inventory" || search) {
    return (
      <Navigate
        to={`${pathname.replace(/^\/inventory/, "/cards")}${search}`}
        replace
      />
    );
  }
  return <PlaceholderPage page="inventory" />;
}
