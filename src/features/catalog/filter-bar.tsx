import { cardCategories } from "@/domain/card";
import { useEffect, useId, useRef, useState } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { Button, IconButton } from "@/components/ui/button";
import {
  pokemonTypes,
  type CardFilters,
  type CatalogSet,
} from "./catalog-client";
import "./catalog.css";

export function FilterBar({
  filters,
  sets,
  onChange,
  ariaLabel = "Filter the Catalog",
  searchOnly = false,
  hideSearch = false,
  landmark = true,
}: {
  ariaLabel?: string;
  landmark?: boolean;
  searchOnly?: boolean;
  hideSearch?: boolean;
  filters: CardFilters;
  sets: CatalogSet[];
  onChange: (filters: CardFilters) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(filters.name ?? "");
  const [previousName, setPreviousName] = useState(filters.name);
  const [more, setMore] = useState(false);
  const visibleTypes = pokemonTypes.filter(
    (type, index) => more || index < 5 || filters.types?.includes(type),
  );
  const hiddenCount = pokemonTypes.length - visibleTypes.length;

  // Synchronize browser Back/Forward without waiting for an effect or resetting focus.
  if (previousName !== filters.name) {
    setPreviousName(filters.name);
    setName(filters.name ?? "");
  }
  useEffect(() => {
    if (name === (filters.name ?? "")) return;
    const timer = window.setTimeout(
      () => onChange({ ...filters, name: name || undefined }),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [name, filters, onChange]);
  const change = (patch: Partial<CardFilters>) =>
    onChange({ ...filters, name: name || undefined, ...patch });
  const Container = landmark ? "search" : "div";
  return (
    <Container
      aria-label={landmark ? ariaLabel : undefined}
      className={searchOnly ? "catalog-quick-search" : "space-y-4"}
    >
      {!hideSearch && (
        <div>
          <label
            className={searchOnly ? "sr-only" : "label mb-2 block"}
            htmlFor={`${id}-name`}
          >
            Card Name
          </label>
          <div className="command-pill flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-surface px-3">
            <MagnifyingGlass size={24} aria-hidden="true" />
            <input
              ref={input}
              id={`${id}-name`}
              name="name"
              type="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent py-2 text-body placeholder:text-ink-muted"
              value={name}
              placeholder="Try Boss's Orders"
              onChange={(event) => setName(event.target.value)}
            />
            {name && (
              <IconButton
                aria-label="Clear search"
                className="border-0 shadow-none"
                onClick={() => {
                  input.current?.focus();
                  setName("");
                  change({ name: undefined });
                }}
              >
                <X size={20} aria-hidden="true" />
              </IconButton>
            )}
          </div>
        </div>
      )}
      {!searchOnly && (
        <>
          <fieldset>
            <legend className="label mb-2">Card Category</legend>
            <div className="flex flex-wrap gap-2">
              {cardCategories.map((category) => (
                <Button
                  key={category}
                  aria-pressed={filters.category === category}
                  className={filters.category === category ? "bg-accent" : ""}
                  onClick={() =>
                    change({
                      category:
                        filters.category === category ? undefined : category,
                    })
                  }
                >
                  {category}
                </Button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label mb-2">Pokémon Type</legend>
            <div className="flex flex-wrap gap-2">
              {visibleTypes.map((type) => (
                <button
                  type="button"
                  key={type}
                  aria-pressed={filters.types?.includes(type) ?? false}
                  className="catalog-type brutal-press label min-h-11 rounded-pill border-2 px-3 py-2"
                  style={{
                    background: `var(--type-${type.toLowerCase()})`,
                    color:
                      type === "Darkness" ? "var(--surface)" : "var(--ink)",
                  }}
                  onClick={() =>
                    change({
                      types: filters.types?.includes(type)
                        ? filters.types.filter((value) => value !== type)
                        : [...(filters.types ?? []), type],
                    })
                  }
                >
                  {filters.types?.includes(type) && (
                    <span aria-hidden="true">✓ </span>
                  )}
                  {type}
                </button>
              ))}
              {(more || hiddenCount > 0) && (
                <Button aria-expanded={more} onClick={() => setMore(!more)}>
                  {more ? "Fewer Types" : `+${hiddenCount} more`}
                </Button>
              )}
            </div>
          </fieldset>
          <div>
            <label className="label mb-2 block" htmlFor={`${id}-set`}>
              Set
            </label>
            <select
              id={`${id}-set`}
              name="set"
              className="catalog-select min-h-11 w-full rounded-pill border border-ink bg-surface px-4 py-2 text-body"
              value={filters.setId ?? ""}
              onChange={(event) =>
                change({ setId: event.target.value || undefined })
              }
            >
              <option value="">All sets</option>
              {filters.setId &&
                !sets.some((set) => set.id === filters.setId) && (
                  <option value={filters.setId}>{filters.setId}</option>
                )}
              {sets.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.name} ({set.id})
                </option>
              ))}
            </select>
          </div>
          <Button
            onClick={() => {
              setName("");
              onChange({});
            }}
          >
            Clear filters
          </Button>
        </>
      )}
    </Container>
  );
}
