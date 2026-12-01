import { cardLegality } from "@/features/decks/validate-legality";
import { expandedBannedCards } from "@/features/decks/expanded-bans";
import type { Card } from "@/domain/card";
import { useEffect, useRef } from "react";
import { useLocation, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, Question, XCircle } from "@phosphor-icons/react";
import { AddToDeckPanel } from "@/features/decks/add-to-deck-panel";
import { CardBreadcrumbs } from "./card-breadcrumbs";
import "./catalog.css";
import { cardQuery, printingsQuery } from "./catalog-queries";
import { CardImage, TypeChips } from "./card-tile";
import { CatalogError } from "./catalog-error";

function Legality({
  format,
  legal,
  via,
}: {
  format: string;
  legal?: boolean;
  via?: string;
}) {
  const Icon = legal === undefined ? Question : legal ? CheckCircle : XCircle;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-pill border-2 px-3 py-2 font-bold ${legal === undefined ? "bg-bg-subtle" : legal ? "bg-success" : "bg-danger-soft"}`}
    >
      <Icon size={20} aria-hidden="true" />
      {format}:{" "}
      {legal === undefined
        ? "Unknown"
        : legal
          ? `Legal${via ? ` via ${via}` : ""}`
          : "Not legal"}
    </span>
  );
}
function ReprintLegality({ card }: { card: Card }) {
  const client = useQueryClient();
  const result = useQuery({
    ...printingsQuery(client, card.name),
    enabled: card.energyKind !== "Basic",
  });
  const evidence = result.data ?? [];
  const standard = cardLegality(
    card,
    "standard",
    evidence,
    expandedBannedCards,
  );
  const expanded = cardLegality(
    card,
    "expanded",
    evidence,
    expandedBannedCards,
  );
  const ready = card.energyKind === "Basic" || result.isSuccess;
  return (
    <div>
      <h3 className="mb-3">Format Legality</h3>
      <div
        className="flex flex-wrap gap-2"
        role="status"
        aria-label="Card Format Legality"
      >
        <Legality
          format="Standard"
          legal={ready ? standard.legal : undefined}
          via={standard.via}
        />
        <Legality
          format="Expanded"
          legal={ready ? expanded.legal : undefined}
          via={expanded.via}
        />
      </div>
      {(standard.via || expanded.via) && ready && (
        <p className="mt-3 text-ink-muted">
          Legal via reprint: a legal printing in the same reprint group makes
          this Card legal.
        </p>
      )}
      {result.isError && (
        <p className="mt-3 text-ink-muted">
          Reprint data could not be checked.{" "}
          <button className="underline" onClick={() => void result.refetch()}>
            Try again
          </button>
        </p>
      )}
      <p className="mt-3 text-ink-muted">
        Data updated{" "}
        {card.updated ? card.updated.slice(0, 10) : "date not supplied"} ·
        TCGdex
      </p>
    </div>
  );
}
export default function CardPage({ profileId }: { profileId: string }) {
  const { id = "" } = useParams();
  const location = useLocation();
  const result = useQuery(cardQuery(id));
  const card = result.data;
  const addPanel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [id, result.isPending]);
  useEffect(() => {
    if (!card || !location.state?.addToDeck) return;
    const frame = requestAnimationFrame(() => addPanel.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [card, location.state]);
  useEffect(() => {
    if (card)
      document.title = `${card.name} · ${card.setId} ${card.number} | Poké·TCG Visualizer`;
  }, [card]);
  return (
    <>
      {card && (
        <CardBreadcrumbs
          setId={card.setId}
          setName={card.setName}
          cardName={card.name}
        />
      )}
      <h1
        ref={heading}
        id="page-title"
        tabIndex={-1}
        className="mb-8 break-words"
      >
        {card?.name ?? (result.isError ? "Card unavailable" : "Loading Card…")}
      </h1>
      {result.isPending && (
        <div
          className="aspect-[63/88] max-w-[300px] rounded-field border-2 border-dashed bg-bg-subtle"
          aria-label="Loading Card detail"
          aria-busy="true"
        />
      )}
      {result.isError && (
        <CatalogError
          message={result.error.message}
          retry={() => void result.refetch()}
        />
      )}
      {card && (
        <div className="grid items-start gap-6 md:grid-cols-2">
          <div className="w-full max-w-[460px]">
            <CardImage key={card.id} card={card} detail />
          </div>
          <section className="min-w-0 space-y-6" aria-labelledby="card-facts">
            <h2 id="card-facts">Card details</h2>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-pill border-2 bg-blue-100 px-3 py-2 font-bold">
                {card.category}
              </span>
              {[
                card.stage,
                card.trainerCategory,
                card.energyKind ? `${card.energyKind} Energy` : undefined,
              ]
                .filter(Boolean)
                .map((value) => (
                  <span key={value} className="rounded-pill border-2 px-3 py-2">
                    {value}
                  </span>
                ))}
            </div>
            {card.subtitle && <p className="text-ink-muted">{card.subtitle}</p>}
            <TypeChips types={card.types} />
            <dl className="space-y-4">
              {[
                ["Set", `${card.setName} (${card.setId})`],
                ["Number", card.number],
                ["Rarity", card.rarity ?? "Not supplied"],
                ["Regulation Mark", card.regulationMark ?? "Not supplied"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="label text-ink-muted">{label}</dt>
                  <dd className="mt-1 break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <ReprintLegality key={card.id} card={card} />
            <div ref={addPanel} tabIndex={-1}>
              <AddToDeckPanel profileId={profileId} card={card} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
