import { useState } from "react";
import { Archive, Cards, Circle, Plus } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { IconButton } from "@/components/ui/button";
import type { Card, CardSummary } from "./catalog-client";
import { cardQuery } from "./catalog-queries";

export function CardImage({
  card,
  detail = false,
  compact = false,
  notOwned = false,
}: {
  card: CardSummary;
  detail?: boolean;
  compact?: boolean;
  notOwned?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="aspect-[63/88] overflow-clip rounded-field border border-ink bg-bg-subtle">
      {card.image && !failed ? (
        <img
          src={`${card.image}/${detail ? "high" : "low"}.webp`}
          alt={`${card.name}, ${card.setId} ${card.number}`}
          width={630}
          height={880}
          loading={detail ? "eager" : "lazy"}
          fetchPriority={detail ? "high" : undefined}
          decoding="async"
          className={`h-full w-full object-contain${notOwned ? " card-image-not-owned" : ""}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-3 text-center">
          <Cards size={compact ? 24 : 32} aria-hidden="true" />
          <span className={compact ? "sr-only" : "font-bold"}>{card.name}</span>
          <span className={compact ? "sr-only" : "text-ink-muted"}>
            Image unavailable
          </span>
        </div>
      )}
    </div>
  );
}
export function TypeChips({ types }: { types: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {types.map((type) => (
        <span
          key={type}
          className="rounded-pill border-2 px-2 py-1 text-label font-bold"
          style={{
            background: `var(--type-${type.toLowerCase()}, var(--blue-100))`,
            color: type === "Darkness" ? "var(--surface)" : "var(--ink)",
          }}
        >
          {type}
        </span>
      ))}
    </div>
  );
}
export function CardTile({
  card,
  search,
  onOpen,
  onAdd,
  ownedQuantity,
}: {
  card: CardSummary;
  ownedQuantity?: number;
  search: string;
  onOpen: (id: string) => void;
  onAdd?: (id: string) => void;
}) {
  // Brief responses omit Types. Hydrate only the mounted virtual rows, through the shared cache.
  // Stored snapshots (e.g. Inventory) already carry Types; never hit the Catalog for them.
  const ownTypes = (card as Card).types;
  const detail = useQuery({
    ...cardQuery(card.id),
    enabled: ownTypes === undefined,
  });
  const types = ownTypes ?? detail.data?.types;
  return (
    <div className="catalog-tile">
      <Link
        data-card-id={card.id}
        to={`/cards/card/${encodeURIComponent(card.id)}${search}`}
        state={{ catalogOrigin: true }}
        onClick={() => onOpen(card.id)}
        aria-label={`${card.name}, ${card.setId} ${card.number}${ownedQuantity === undefined ? "" : ownedQuantity > 0 ? `, OWNED · ${ownedQuantity}` : ", NOT OWNED"}${types?.length ? `, ${types.join(", ")}` : ""}`}
        className="brutal-press block rounded-panel border border-ink bg-surface p-2"
      >
        <CardImage key={card.id} card={card} notOwned={ownedQuantity === 0} />
        <div className="space-y-2 px-1 pb-1 pt-3">
          <p className="catalog-card-name font-bold leading-snug">
            {card.name}
          </p>
          <p className="break-words text-label tabular-nums text-ink-muted">
            {card.setId.toUpperCase()} · {card.number}
          </p>
          {ownedQuantity !== undefined && (
            <span
              className={`inline-flex flex-wrap items-center gap-1 rounded-pill border-2 px-2 py-1 text-label font-bold ${ownedQuantity > 0 ? "bg-blue-200" : "bg-bg-subtle"}`}
            >
              {ownedQuantity > 0 ? (
                <Archive size={20} aria-hidden="true" />
              ) : (
                <Circle size={20} aria-hidden="true" />
              )}
              {ownedQuantity > 0 ? `OWNED · ${ownedQuantity}` : "NOT OWNED"}
            </span>
          )}
          {types && <TypeChips types={types} />}
        </div>
      </Link>
      {onAdd && (
        <IconButton
          aria-label={`Add ${card.name}, ${card.setId} ${card.number} to deck`}
          data-add-card-id={card.id}
          className="absolute right-3 top-3 bg-accent"
          onClick={() => onAdd(card.id)}
        >
          <Plus size={24} aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}
