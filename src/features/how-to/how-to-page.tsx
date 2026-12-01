import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { LearningCard } from "./learning-card";
import { learningTopics } from "./content";

const knownTopicIds = new Set(learningTopics.map((topic) => topic.id));

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Scroll the target into view, then move focus to it without scrolling again. */
async function scrollAndFocus(element: HTMLElement): Promise<void> {
  let result: unknown;
  try {
    result = element.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "center",
    });
  } catch {
    result = undefined;
  }
  // Modern browsers return a promise that resolves when scrolling settles;
  // `await undefined` is a no-op elsewhere. Focus runs after scrolling.
  if (result instanceof Promise) {
    try {
      await result;
    } catch {
      /* scrolling can't block focus */
    }
  }
  element.focus({ preventScroll: true });
}

/** How to: Learning Cards in a bento Topic grid (issue #9). */
export function HowToPage() {
  const { topicId } = useParams<{ topicId?: string }>();
  // User toggles override the route-driven default; expansion itself is derived.
  const [overrides, setOverrides] = useState<Readonly<Record<string, boolean>>>(
    {},
  );

  // Deep link `#/how-to/:topicId` expands that card.
  const deepLinkedTopicId =
    topicId && knownTopicIds.has(topicId) ? topicId : undefined;

  const isExpanded = (id: string): boolean =>
    overrides[id] ?? id === deepLinkedTopicId;

  const toggle = useCallback(
    (id: string) => {
      setOverrides((previous) => ({
        ...previous,
        [id]: !(previous[id] ?? id === deepLinkedTopicId),
      }));
    },
    [deepLinkedTopicId],
  );

  // Deep link `#/how-to/:topicId`: scroll to and focus that card.
  useEffect(() => {
    if (!deepLinkedTopicId) return;
    const card = document.getElementById(`learning-card-${deepLinkedTopicId}`);
    if (!card) return;

    // Run after the app shell's own page-title focus, so the card wins.
    const timer = window.setTimeout(() => {
      void scrollAndFocus(card);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [deepLinkedTopicId]);

  return (
    <>
      <p className="label mb-4 mt-4 text-ink-muted">
        A little knowledge. A big play.
      </p>
      <h1 id="page-title" tabIndex={-1} className="mb-4 w-fit max-w-full">
        How to
      </h1>
      <p className="mb-8 max-w-[640px] text-body text-ink-muted">
        Learning Cards for new players: the core mechanics, Energy, Pokémon,
        Trainer Categories and Deck building. Every topic links to the official
        rules.
      </p>
      <div className="learning-topic-grid grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {learningTopics.map((topic) => (
          <LearningCard
            key={topic.id}
            topic={topic}
            expanded={isExpanded(topic.id)}
            onToggle={toggle}
          />
        ))}
      </div>
    </>
  );
}
