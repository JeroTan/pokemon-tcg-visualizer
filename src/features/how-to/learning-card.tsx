import { CaretRight } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LearningTopic } from "./content";

const tintClass: Record<LearningTopic["tint"], string> = {
  surface: "bg-surface",
  "blue-100": "bg-blue-100",
  "blue-200": "bg-blue-200",
  "blue-300": "bg-blue-300",
};

/**
 * A single Learning Card overview tile (DESIGN.md §5): blue-tint panel, icon in
 * a circle, sticker, uppercase H2 title (H3 size), 1–3 sentence summary and a
 * "Read more" secondary-button link to the standalone topic page. Nothing
 * expands in place; no per-tile Official rules link.
 */
export function LearningCard({ topic }: { topic: LearningTopic }) {
  const cardId = `learning-card-${topic.id}`;
  const titleId = `${cardId}-title`;
  const Icon = topic.icon;
  return (
    <article
      id={cardId}
      aria-labelledby={titleId}
      data-topic-id={topic.id}
      className={cn(
        "learning-card panel flex h-fit flex-col gap-4",
        tintClass[topic.tint],
        topic.wide ? "learning-card-wide md:col-span-2" : undefined,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <span
          aria-hidden="true"
          className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-pill border border-ink bg-surface shadow-brutal-sm"
        >
          <Icon size={24} />
        </span>
        <span aria-hidden="true" className="sticker label">
          {topic.sticker}
        </span>
      </div>
      <h2 id={titleId} className="text-h3 font-bold uppercase tracking-[0.04em]">
        {topic.title}
      </h2>
      <p className="text-body">{topic.summary}</p>
      <Button asChild variant="secondary" className="w-fit max-w-full">
        <Link to={`/how-to/${topic.id}`}>
          Read more{" "}
          <span className="sr-only">about {topic.title}</span>
          <CaretRight size={20} aria-hidden="true" />
        </Link>
      </Button>
    </article>
  );
}
