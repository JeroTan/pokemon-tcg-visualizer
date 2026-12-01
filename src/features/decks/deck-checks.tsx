import type { MouseEvent } from "react";
import {
  CheckCircle,
  PencilSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { constructionRules } from "./construction-rules";
import { cardRowId } from "./deck-row-id";
import type { Violation } from "./validate-construction";

export function DeckStatus({
  violations,
}: {
  violations: readonly Violation[];
}) {
  const draft = violations.length > 0;
  const Icon = draft ? PencilSimple : CheckCircle;
  return (
    <span
      className={`label inline-flex items-center gap-2 rounded-pill border-2 px-3 py-2 ${draft ? "bg-accent" : "bg-success"}`}
    >
      <Icon size={20} weight="bold" aria-hidden="true" />
      {draft ? `DRAFT · ${violations.length}` : "VALID"}
    </span>
  );
}

/** Focus and scroll without changing the application's hash route. */
function jumpTo(event: MouseEvent<HTMLAnchorElement>, id: string) {
  event.preventDefault();
  const target = document.getElementById(id);
  target?.focus();
  target?.scrollIntoView?.({ block: "center", behavior: "instant" });
}

export function DeckChecks({
  violations,
}: {
  violations: readonly Violation[];
}) {
  return (
    <section className="space-y-3 border-t pt-4">
      <h2 className="text-h3">Deck checks</h2>
      <div
        role="status"
        aria-label="Deck checks"
        aria-live="polite"
        aria-atomic="true"
        className="space-y-4"
      >
        <div className="space-y-3">
          <h3>Construction</h3>
          {violations.length ? (
            <ul role="list" className="space-y-4">
              {violations.map((violation) => (
                <li
                  key={`${violation.code}:${violation.cardIds.join(",")}`}
                  className="space-y-2"
                >
                  <p className="flex items-start gap-2">
                    <WarningCircle
                      size={20}
                      weight="bold"
                      aria-hidden="true"
                      className="mt-1 shrink-0"
                    />
                    <span className="min-w-0 break-words">
                      {violation.message}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {violation.cardIds.length &&
                    !["C1", "C2"].includes(violation.code) ? (
                      violation.cardIds.map((id) => (
                        <a
                          key={id}
                          href={`#${cardRowId(id)}`}
                          onClick={(event) => jumpTo(event, cardRowId(id))}
                          className="break-all py-1 font-bold underline"
                        >
                          Go to {id}
                        </a>
                      ))
                    ) : (
                      <a
                        href="#deck-cards"
                        onClick={(event) => jumpTo(event, "deck-cards")}
                        className="py-1 font-bold underline"
                      >
                        Go to Cards in this Deck
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>No Construction violations.</p>
          )}
        </div>
        <div className="space-y-3">
          <h3>Format legality</h3>
          <p className="text-ink-muted">
            Format legality checks are not available yet.
          </p>
        </div>
      </div>
      <p className="text-ink-muted">
        Rules source:{" "}
        <a className="underline" href={constructionRules.source}>
          Advanced Player’s Rulebook
        </a>{" "}
        · effective {constructionRules.effective}
      </p>
    </section>
  );
}
