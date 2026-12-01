import { useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Question, XCircle } from "@phosphor-icons/react";
import { AddToDeckPanel } from "@/features/decks/add-to-deck-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cardQuery } from "./catalog-queries";
import { CardImage, TypeChips } from "./card-tile";
import { CatalogError } from "./catalog-error";

function Legality({ format, legal }: { format: string; legal?: boolean }) {
  const Icon = legal === undefined ? Question : legal ? CheckCircle : XCircle;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-pill border-2 px-3 py-2 font-bold ${legal === undefined ? "bg-bg-subtle" : legal ? "bg-success" : "bg-danger-soft"}`}
    >
      <Icon size={20} aria-hidden="true" />
      {format}:{" "}
      {legal === undefined ? "Unknown" : legal ? "Legal" : "Not legal"}
    </span>
  );
}
export default function CardDetail({ profileId }: { profileId: string }) {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const result = useQuery(cardQuery(id));
  const card = result.data;
  const addPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!card || !location.state?.addToDeck) return;
    const frame = requestAnimationFrame(() => addPanel.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [card, location.state]);
  useEffect(() => {
    if (card)
      document.title = `${card.name} · ${card.setId} ${card.number} | Poké·TCG Visualizer`;
  }, [card]);
  const close = () => {
    if (location.state?.catalogOrigin) navigate(-1);
    else navigate(`/inventory${location.search}`, { replace: true });
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="catalog-detail-panel"
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DialogTitle className="mb-3 pr-12 text-h2 font-bold">
          {card?.name ?? "Card detail"}
        </DialogTitle>
        <DialogDescription className="mb-6 text-ink-muted">
          {card
            ? `${card.setName} · ${card.number}`
            : "Loading this Card from the Catalog."}
        </DialogDescription>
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
            <CardImage key={card.id} card={card} detail />
            <div className="space-y-6">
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
                    <span
                      key={value}
                      className="rounded-pill border-2 px-3 py-2"
                    >
                      {value}
                    </span>
                  ))}
              </div>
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
              <div>
                <h3 className="mb-3">Format Legality</h3>
                <div className="flex flex-wrap gap-2">
                  <Legality format="Standard" legal={card.legal.standard} />
                  <Legality format="Expanded" legal={card.legal.expanded} />
                </div>
                <p className="mt-3 text-ink-muted">
                  Data updated{" "}
                  {card.updated
                    ? card.updated.slice(0, 10)
                    : "date not supplied"}{" "}
                  · TCGdex
                </p>
              </div>
              <div ref={addPanel} tabIndex={-1}>
                <AddToDeckPanel profileId={profileId} card={card} />
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
