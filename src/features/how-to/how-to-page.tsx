import { LearningCard } from "./learning-card";
import { learningTopics } from "./content";

/** How to overview (#/how-to): Learning Card tiles in a bento Topic grid (issue #9). */
export function HowToPage() {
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
      <div className="learning-topic-grid grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {learningTopics.map((topic) => (
          <LearningCard key={topic.id} topic={topic} />
        ))}
      </div>
    </>
  );
}
