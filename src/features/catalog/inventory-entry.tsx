import { Navigate, useLocation } from "react-router-dom";

/** Legacy Inventory catalog URLs (old `/inventory/card/:id` links) redirect to All Cards. */
export function InventoryEntry() {
  const { pathname, search } = useLocation();
  return (
    <Navigate
      to={`${pathname.replace(/^\/inventory/, "/cards")}${search}`}
      replace
    />
  );
}
