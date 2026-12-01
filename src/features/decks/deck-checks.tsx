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
  cardNames = {},
}: {
  violations: readonly Violation[];
  announce?: boolean;
  updated?: string;
  pendingNames?: string[];
  incompleteNames?: string[];
  pending?: boolean;
  incomplete?: boolean;
  /** Optional card-id → display name (e.g. "Boss's Orders, Paldea Evolved 172"); falls back to the raw id. */
  cardNames?: Record<string, string>;
}) {
  // Count jump-link names so duplicates can be made unique per Violation.
  const jumpNameCounts = new Map<string, number>();
  for (const violation of violations) {
    if (["C1", "C2"].includes(violation.code)) continue;
    for (const id of violation.cardIds) {
      const name = cardNames[id] ?? id;
      jumpNameCounts.set(name, (jumpNameCounts.get(name) ?? 0) + 1);
    }
  }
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
                  {group.map((violation, violationIndex) => (
                    <li
                      key={`${violation.kind}:${violation.code}:${violation.cardIds.join(",")}:${violationIndex}`}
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
                          violation.cardIds.map((id) => {
                            const name = cardNames[id] ?? id;
                            return (
                              <a
                                key={id}
                                href={`#${cardRowId(id)}`}
                                onClick={(event) => jumpTo(event, cardRowId(id))}
                                className="inline-flex min-h-11 items-center break-words font-bold underline"
                              >
                                Go to {name}
                                {(jumpNameCounts.get(name) ?? 0) > 1 && (
                                  <span className="sr-only">
                                    {" "}
                                    ({violation.message})
                                  </span>
                                )}
                              </a>
                            );
                          })
                        ) : (
                          <a
                            href="#deck-cards"
                            onClick={(event) => jumpTo(event, "deck-cards")}
                            className="inline-flex min-h-11 items-center font-bold underline"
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
