import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useLocation } from "react-router-dom";
import { Sliders } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FilterBar } from "./filter-bar";

const expandedEntries = new Map<string, boolean>();

/** Only the compact row sticks; the full desktop panel stays in document flow. */
export function CatalogFilterShell({
  count,
  compact = false,
  ...filters
}: ComponentProps<typeof FilterBar> & { count: string; compact?: boolean }) {
  const { key } = useLocation();
  const [open, setOpen] = useState(() => expandedEntries.get(key) ?? false);
  const [drawer, setDrawer] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    expandedEntries.set(key, open);
    if (expandedEntries.size > 20)
      expandedEntries.delete(expandedEntries.keys().next().value!);
  }, [key, open]);
  useLayoutEffect(() => {
    if (compact) return;
    const root = document.documentElement;
    const update = () => {
      const height =
        window.innerWidth >= 1024
          ? (bar.current?.getBoundingClientRect().height ?? 0)
          : 0;
      root.style.setProperty("--catalog-sticky-height", `${height}px`);
      root.classList.add("catalog-scrolling");
    };
    const observer = new ResizeObserver(update);
    if (bar.current) observer.observe(bar.current);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      root.classList.remove("catalog-scrolling");
      root.style.removeProperty("--catalog-sticky-height");
    };
  }, [compact]);
  if (compact)
    return (
      <div className="space-y-3">
        <FilterBar {...filters} searchOnly />
        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          <Sliders size={20} aria-hidden="true" />
          Filters
        </Button>
        {open && <FilterBar {...filters} hideSearch landmark={false} />}
        <p className="font-bold tabular-nums">{count}</p>
      </div>
    );
  return (
    <>
      <div ref={bar} className="catalog-compact-bar">
        <div className="hidden min-w-0 flex-1 lg:block">
          <FilterBar {...filters} searchOnly />
        </div>
        <Button
          className="hidden lg:inline-flex"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Sliders size={24} aria-hidden="true" />
          Filters
        </Button>
        <div className="lg:hidden">
          <Dialog open={drawer} onOpenChange={setDrawer}>
            <DialogTrigger asChild>
              <Button>
                <Sliders size={24} aria-hidden="true" />
                Filters
              </Button>
            </DialogTrigger>
            <DialogContent
              drawer
              closeLabel="Close filters"
              className="w-[min(480px,calc(100%-24px))]"
            >
              <DialogTitle className="mb-2 pr-12 text-h2 font-bold">
                Filters
              </DialogTitle>
              <DialogDescription className="mb-6">
                Filter Cards by name, Category, Type and set.
              </DialogDescription>
              <FilterBar {...filters} />
              <Button
                variant="strong"
                className="mt-6"
                onClick={() => setDrawer(false)}
              >
                Show Cards
              </Button>
            </DialogContent>
          </Dialog>
        </div>
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="font-bold tabular-nums"
        >
          {count}
        </p>
      </div>
      {open && (
        <div className="catalog-filter-panel panel mt-4 hidden bg-blue-100 lg:block">
          <FilterBar {...filters} hideSearch />
        </div>
      )}
    </>
  );
}
