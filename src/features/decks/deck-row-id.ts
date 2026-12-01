/** A stable DOM target for an opaque Catalog card ID. */
export function cardRowId(cardId: string): string {
  return `deck-card-${encodeURIComponent(cardId)}`;
}
