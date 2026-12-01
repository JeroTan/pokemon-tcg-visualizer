import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  defaultRangeExtractor,
  useWindowVirtualizer,
  type VirtualItem,
} from "@tanstack/react-virtual";
import { CardTile } from "./card-tile";
import type { CardSummary } from "./catalog-client";

export interface CardGridLayout {
  width: number;
  top: number;
  viewportWidth: number;
  measurements: VirtualItem[];
}

function subscribe(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}
export function CardGrid({
  cards,
  search,
  hasNextPage,
  fetchNextPage,
  onOpen,
  onAdd,
  returnPosition,
  ownedQuantities,
}: {
  returnPosition?: { y: number; id: string; layout: CardGridLayout };
  cards: CardSummary[];
  ownedQuantities?: Record<string, number>;
  search: string;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  onOpen: (id: string, layout: CardGridLayout) => void;
  onAdd?: (id: string, layout: CardGridLayout) => void;
}) {
  const width = useSyncExternalStore(
    subscribe,
    () => window.innerWidth,
    () => 375,
  );
  const columns = width >= 1280 ? 6 : width >= 1024 ? 4 : width >= 640 ? 3 : 2;
  const ref = useRef<HTMLDivElement>(null);
  const savedLayout =
    returnPosition?.layout.viewportWidth === width
      ? returnPosition.layout
      : undefined;
  const [metrics, setMetrics] = useState(
    () => savedLayout ?? { width: 600, top: 0 },
  );
  const [focusedRow, setFocusedRow] = useState<number | undefined>(() => {
    const index = cards.findIndex((card) => card.id === returnPosition?.id);
    return index < 0 ? undefined : Math.floor(index / columns);
  });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      const rect = node.getBoundingClientRect();
      setMetrics((previous) =>
        previous.width === rect.width &&
        previous.top === rect.top + window.scrollY
          ? previous
          : { width: rect.width, top: rect.top + window.scrollY },
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const rows = Math.ceil(cards.length / columns);
  // Include one retained row so virtualization never unmounts the keyboard's focused Card.
  const virtualizer = useWindowVirtualizer({
    count: rows,
    initialOffset: returnPosition?.y ?? 0,
    initialMeasurementsCache: savedLayout?.measurements,
    estimateSize: () =>
      (((metrics.width - (columns - 1) * 16) / columns - 22) * 88) / 63 + 150,
    overscan: 3,
    scrollMargin: metrics.top,
    rangeExtractor: (range) =>
      [
        ...new Set([
          ...defaultRangeExtractor(range),
          ...(focusedRow !== undefined && focusedRow < rows
            ? [focusedRow]
            : []),
        ]),
      ].sort((a, b) => a - b),
  });
  const virtualRows = virtualizer.getVirtualItems();
  const snapshot = (): CardGridLayout => ({
    width: metrics.width,
    top: metrics.top,
    viewportWidth: width,
    measurements: virtualizer.takeSnapshot(),
  });
  const lastRow = virtualRows.at(-1)?.index;
  useEffect(() => {
    if (hasNextPage && (lastRow === undefined || lastRow >= rows - 3))
      fetchNextPage();
  }, [lastRow, rows, hasNextPage, fetchNextPage]);
  return (
    <div
      ref={ref}
      role="list"
      aria-label="Cards"
      className="relative mt-6"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualRows.map((row) => (
        <div
          key={row.key}
          data-index={row.index}
          ref={virtualizer.measureElement}
          role="presentation"
          className="catalog-grid-row absolute left-0 top-0 w-full"
          style={
            {
              "--catalog-columns": columns,
              transform: `translateY(${row.start - metrics.top}px)`,
            } as React.CSSProperties
          }
        >
          {cards
            .slice(row.index * columns, (row.index + 1) * columns)
            .map((card, index) => (
              <div
                role="listitem"
                key={card.id}
                aria-posinset={row.index * columns + index + 1}
                aria-setsize={hasNextPage ? -1 : cards.length}
                onFocusCapture={(event) => {
                  setFocusedRow(row.index);
                  const target = event.target as HTMLElement;
                  const top = target.getBoundingClientRect().top;
                  const clearance =
                    Number.parseFloat(
                      getComputedStyle(document.documentElement)
                        .scrollPaddingTop,
                    ) || 0;
                  if (top < clearance)
                    window.scrollBy({
                      top: top - clearance,
                      behavior: "instant",
                    });
                }}
              >
                <CardTile
                  card={card}
                  ownedQuantity={ownedQuantities?.[card.id]}
                  search={search}
                  onOpen={(id) => onOpen(id, snapshot())}
                  onAdd={onAdd ? (id) => onAdd(id, snapshot()) : undefined}
                />
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}
