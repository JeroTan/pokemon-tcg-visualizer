import type { MouseEvent } from "react";
import {
  CheckCircle,
  PencilSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { constructionRules } from "./construction-rules";
import { legalityRules } from "./expanded-bans";
import { cardRowId } from "./deck-row-id";
import type { Violation } from "./validate-construction";

export function DeckStatus({
  violations,
  pending = false,
  incomplete = false,
  unchecked = false,
}: {
  violations: readonly Violation[];
  pending?: boolean;
  incomplete?: boolean;
  unchecked?: boolean;
}) {
  const draft = violations.length > 0;
  const uncertain = unchecked || pending || incomplete;
  const Icon = uncertain ? WarningCircle : draft ? PencilSimple : CheckCircle;
  return (
    <span
      role={unchecked ? "img" : undefined}
      aria-label={
        unchecked
          ? "Format legality not checked yet. Open the Deck to check."
          : undefined
      }
      className={`label inline-flex items-center gap-2 rounded-pill border-2 px-3 py-2 ${uncertain ? "bg-bg-subtle" : draft ? "bg-accent" : "bg-success"}`}
    >
      <Icon size={20} weight="bold" aria-hidden="true" />
      {unchecked
        ? "OPEN TO CHECK"
        : pending
          ? "CHECKING…"
          : incomplete
            ? "CHECKS INCOMPLETE"
            : draft
              ? `DRAFT · ${violations.length}`
              : "VALID"}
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
  announce = true,
  updated = "date not supplied",
  pendingNames = [],
  incompleteNames = [],
  pending = false,
  incomplete = false,
}: {
  violations: readonly Violation[];
  announce?: boolean;
  updated?: string;
  pendingNames?: string[];
  incompleteNames?: string[];
  pending?: boolean;
  incomplete?: boolean;
}) {
  return (
    <section className="space-y-3 border-t pt-4">
      <h2 className="text-h3">Deck checks</h2>
      <div
        role={announce ? "status" : "region"}
        aria-label="Deck checks"
        aria-live={announce ? "polite" : "off"}
        aria-atomic={announce ? true : undefined}
        className="space-y-4"
      >
        {(["construction", "legality"] as const).map((kind) => {
          const group = violations.filter((v) => v.kind === kind);
          return (
            <div key={kind} className="space-y-3">
              <h3>
                {kind === "construction" ? "Construction" : "Format legality"}
              </h3>
              {group.length ? (
                <ul role="list" className="space-y-4">
                  {group.map((violation) => (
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
              ) : kind === "construction" || (!pending && !incomplete) ? (
                <p>
                  No{" "}
                  {kind === "construction" ? "Construction" : "Format legality"}{" "}
                  violations.
                </p>
              ) : null}
              {kind === "legality" && pending && (
                <p>Checking… {pendingNames.join(", ")}</p>
              )}
              {kind === "legality" && incomplete && (
                <p>
                  Couldn’t check{" "}
                  {incompleteNames.join(", ") || "Format legality"}. Refresh
                  card data to try again.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-ink-muted">
        Rules source:{" "}
        <a className="underline" href={constructionRules.source}>
          Advanced Player’s Rulebook
        </a>{" "}
        ·{" "}
        <a className="underline" href={legalityRules.rotationSource}>
          Rotation source
        </a>
        {" · "}
        <a className="underline" href={legalityRules.bannedSource}>
          Banned list
        </a>
      </p>
      <p className="text-ink-muted">
        Standard 2026 rotation, effective {legalityRules.rotation} · Banned list
        read {legalityRules.bannedListRead} · Card data updated {updated}
      </p>
    </section>
  );
}
