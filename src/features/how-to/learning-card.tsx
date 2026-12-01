import { ArrowSquareOut, CaretDown } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { LearningBlock, LearningTopic } from "./content";

const tintClass: Record<LearningTopic["tint"], string> = {
  surface: "bg-surface",
  "blue-100": "bg-blue-100",
  "blue-200": "bg-blue-200",
  "blue-300": "bg-blue-300",
};

function renderBlock(block: LearningBlock, key: number) {
  if (block.kind === "paragraph") {
    return (
      <p key={key} className="text-body">
        {block.text}
      </p>
    );
  }
  const items = block.items.map((item, index) => (
    <li key={index}>{item}</li>
  ));
  return block.ordered ? (
    <ol key={key} className="list-decimal space-y-2 pl-6 text-body">
      {items}
    </ol>
  ) : (
    <ul key={key} className="list-disc space-y-2 pl-6 text-body">
      {items}
    </ul>
  );
}

/** A single Learning Card (DESIGN.md §5): panel, icon, h2 title, summary, expandable detail, official rules link. */
export function LearningCard({
  topic,
  expanded,
  onToggle,
}: {
  topic: LearningTopic;
  expanded: boolean;
  onToggle: (id: string) => void;
}) {
  const cardId = `learning-card-${topic.id}`;
  const titleId = `${cardId}-title`;
  const detailsId = `${cardId}-details`;
  const Icon = topic.icon;
  return (
    <article
      id={cardId}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-topic-id={topic.id}
      className={cn(
        "learning-card panel flex flex-col gap-4",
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
      <button
        type="button"
        className="brutal-press label inline-flex min-h-11 w-fit items-center gap-2 rounded-pill border border-ink bg-surface px-4 py-2"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => onToggle(topic.id)}
      >
        <CaretDown
          size={20}
          aria-hidden="true"
          className={cn(
            "motion-safe:transition-transform",
            expanded ? "rotate-180" : undefined,
          )}
        />
        {expanded ? "Show less" : "Read more"}
        {" "}
        <span className="sr-only">about {topic.title}</span>
      </button>
      <div
        id={detailsId}
        hidden={!expanded}
        className="learning-card-details space-y-4"
      >
        {topic.body.map((block, index) => renderBlock(block, index))}
        <p className="mt-4 text-label text-ink">
          Source: {topic.sources.join(" · ")}
        </p>
      </div>
      <a
        href={topic.officialLink}
        target="_blank"
        rel="noopener noreferrer"
        className="brutal-press label mt-auto inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-pill border border-ink bg-surface px-4 py-2"
      >
        <ArrowSquareOut size={20} aria-hidden="true" />
        <span>
          Official rules
          <span className="sr-only"> for {topic.title}</span>
          <span className="sr-only"> (opens in new tab)</span>
        </span>
      </a>
    </article>
  );
}
