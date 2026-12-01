import { useEffect, useRef } from "react";
import { ArrowSquareOut } from "@phosphor-icons/react";
import { Link, useParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import type { LearningBlock, LearningTopic } from "./content";
import { learningTopics } from "./content";

function renderBlock(block: LearningBlock, key: number) {
  if (block.kind === "paragraph") {
    return (
      <div key={key} className="panel bg-surface">
        <p className="text-body">{block.text}</p>
      </div>
    );
  }
  const items = block.items.map((item, index) => <li key={index}>{item}</li>);
  return (
    <div key={key} className="panel bg-surface">
      {block.ordered ? (
        <ol className="list-decimal space-y-2 pl-6 text-body">{items}</ol>
      ) : (
        <ul className="list-disc space-y-2 pl-6 text-body">{items}</ul>
      )}
    </div>
  );
}

/**
 * Standalone How to topic page (#/how-to/:topicId, DESIGN.md §5): breadcrumbs
 * **How to › {Topic}**, focused H1, icon + sticker, full body in a readable
 * single column on white panels, Official rules link, Source line and
 * Previous/Next topic links. Unknown ids show "Topic not found".
 */
export function TopicPage() {
  const { topicId } = useParams<{ topicId: string }>();
  const topicIndex = learningTopics.findIndex(
    (candidate) => candidate.id === topicId,
  );
  const topic: LearningTopic | undefined =
    topicIndex >= 0 ? learningTopics[topicIndex] : undefined;
  const previous = topicIndex > 0 ? learningTopics[topicIndex - 1] : undefined;
  const next =
    topicIndex >= 0 && topicIndex < learningTopics.length - 1
      ? learningTopics[topicIndex + 1]
      : undefined;
  const heading = useRef<HTMLHeadingElement>(null);

  // Focus moves to the H1 on arrival; scroll back to the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [topicId]);

  // Page title "{Topic} · How to".
  useEffect(() => {
    document.title = topic
      ? `${topic.title} · How to`
      : "Topic not found · How to";
  }, [topic, topicId]);

  if (!topic) {
    return (
      <div className="mx-auto w-full max-w-[70ch]">
        <Breadcrumbs
          items={[
            { label: "How to", to: "/how-to" },
            { label: "Topic not found" },
          ]}
        />
        <h1
          ref={heading}
          id="page-title"
          tabIndex={-1}
          className="mb-6 w-fit max-w-full break-words"
        >
          Topic not found
        </h1>
        <p className="panel bg-surface text-body">
          There is no How to topic at this address.
        </p>
        <p className="mt-6">
          <Link
            to="/how-to"
            className="brutal-press label inline-flex min-h-11 w-fit items-center gap-2 rounded-pill border border-ink bg-surface px-4 py-2"
          >
            Back to How to
          </Link>
        </p>
      </div>
    );
  }

  const Icon = topic.icon;
  return (
    <div className="mx-auto w-full max-w-[70ch]">
      <Breadcrumbs
        items={[
          { label: "How to", to: "/how-to" },
          { label: topic.title },
        ]}
      />
      <header className="mb-6">
        <h1
          ref={heading}
          id="page-title"
          tabIndex={-1}
          className="mb-4 w-fit max-w-full break-words"
        >
          {topic.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4">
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
      </header>
      <div className="space-y-4">
        {topic.body.map((block, index) => renderBlock(block, index))}
      </div>
      <div className="mt-8 space-y-4">
        <a
          href={topic.officialLink}
          target="_blank"
          rel="noopener noreferrer"
          className="brutal-press label inline-flex min-h-11 w-fit max-w-full items-center gap-2 rounded-pill border border-ink bg-surface px-4 py-2"
        >
          <ArrowSquareOut size={20} aria-hidden="true" />
          <span>
            Official rules
            <span className="sr-only"> for {topic.title}</span>
            <span className="sr-only"> (opens in new tab)</span>
          </span>
        </a>
        <p className="panel bg-surface text-label text-ink-muted">
          Source: {topic.sources.join(" · ")}
        </p>
      </div>
      <nav
        aria-label="Topic navigation"
        className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-between"
      >
        {previous ? (
          <Link
            to={`/how-to/${previous.id}`}
            className="brutal-press panel flex min-h-11 max-w-full flex-col gap-1 bg-surface"
          >
            <span className="label text-ink-muted">‹ Previous topic</span>
            <span className="font-bold">{previous.title}</span>
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
        {next ? (
          <Link
            to={`/how-to/${next.id}`}
            className="brutal-press panel flex min-h-11 max-w-full flex-col gap-1 bg-surface sm:ml-auto sm:text-right"
          >
            <span className="label text-ink-muted">Next topic ›</span>
            <span className="font-bold">{next.title}</span>
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
      </nav>
    </div>
  );
}
