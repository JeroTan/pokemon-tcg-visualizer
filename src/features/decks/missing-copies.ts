/** Ownership is per Card id, including Basic Energy and separate printings. */
export function missingCopies(
  entries: readonly { cardId: string; qty: number }[],
  ownedMap: Readonly<Record<string, number>>,
) {
  const copies = entries.map(({ cardId, qty }) => {
    const owned = ownedMap[cardId] ?? 0;
    return { cardId, needed: qty, owned, missing: Math.max(0, qty - owned) };
  });
  return {
    entries: copies,
    totalMissing: copies.reduce((total, entry) => total + entry.missing, 0),
  };
}
