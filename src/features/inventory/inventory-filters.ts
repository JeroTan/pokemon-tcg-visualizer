import type { Card } from "@/domain/card";
import type { CardFilters } from "@/features/catalog/catalog-client";

/** Filtering runs locally over stored snapshots; Inventory never calls TCGdex. */
export function matchesInventoryFilters(
  card: Card,
  filters: CardFilters,
): boolean {
  const name = filters.name?.trim().toLowerCase();
  if (name && !card.name.toLowerCase().includes(name)) return false;
  if (filters.category && card.category !== filters.category) return false;
  if (
    filters.types?.length &&
    !filters.types.some((type) => (card.types ?? []).includes(type))
  )
    return false;
  if (filters.setId && card.setId !== filters.setId) return false;
  return true;
}
