import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Archive,
  BookOpenText,
  Cards,
  List,
  Stack,
} from "@phosphor-icons/react";
import { IconButton } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProfileSwitcher } from "@/features/profiles/profile-switcher";
import type { Profile } from "@/features/profiles/profile-store";
import { profileStore } from "@/features/profiles/profile-store";
import { cn } from "@/lib/utils";

import { Wordmark } from "./wordmark";

const sections = [
  { path: "/inventory", name: "Inventory", icon: Archive },
  { path: "/cards", name: "All Cards", icon: Cards },
  { path: "/decks", name: "Decks", icon: Stack },
  { path: "/how-to", name: "How to", icon: BookOpenText },
];


function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-4">
        {sections.map(({ path, name, icon: Icon }) => (
          <li key={path}>
            <NavLink
              to={path}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "brutal-press label flex min-h-11 items-center gap-3 rounded-pill border border-ink px-4 py-3",
                  isActive ? "bg-blue-600 text-white" : "bg-surface",
                )
              }
            >
              <Icon size={24} className="shrink-0" aria-hidden="true" />
              {name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppShell({
  active,
  onActiveChange,
}: {
  active: Profile;
  onActiveChange: (profile: Profile) => void;
}) {
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const navigating = useRef(false);
  const previousPathname = useRef(location.pathname);

  useEffect(() => {
    // Move focus to the page title on route changes only, never on initial load.
    if (previousPathname.current === location.pathname) return;
    previousPathname.current = location.pathname;
    if (drawer) return;
    const focusTitle = () => {
      const title = document.getElementById("page-title");
      if (!title?.getClientRects().length) return false;
      title.focus();
      return true;
    };
    if (focusTitle()) return;
    // Lazy routes may not have committed their heading when navigation starts.
    const observer = new MutationObserver(() => {
      if (focusTitle()) observer.disconnect();
    });
    const content = document.getElementById("content");
    if (content) observer.observe(content, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [location.pathname, drawer]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => {
      if (desktop.matches) setDrawer(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  return (
    <>
      <a
        href="#content"
        className="skip-link brutal-press rounded-pill border border-ink bg-accent px-4 py-3 font-bold"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("page-title")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-nav flex h-[var(--nav-height)] items-center justify-between gap-3 border-b border-ink bg-surface px-4 lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Dialog open={drawer} onOpenChange={setDrawer}>
            <DialogTrigger asChild>
              <IconButton
                className="lg:hidden"
                aria-label="Open navigation"
                aria-expanded={drawer}
              >
                <List size={24} aria-hidden="true" />
              </IconButton>
            </DialogTrigger>
            <DialogContent
              drawer
              closeLabel="Close navigation"
              onCloseAutoFocus={(event) => {
                if (navigating.current) {
                  event.preventDefault();
                  navigating.current = false;
                  document.getElementById("page-title")?.focus();
                }
              }}
            >
              <DialogTitle className="mb-2 pr-12 text-h2 font-bold">
                Explore
              </DialogTitle>
              <DialogDescription className="mb-8 text-ink-muted">
                Your next move starts here.
              </DialogDescription>
              <Navigation
                onNavigate={() => {
                  navigating.current = true;
                  setDrawer(false);
                }}
              />
            </DialogContent>
          </Dialog>
          <Link
            to="/inventory"
            aria-label="Poké TCG Visualizer home"
            className="inline-flex min-h-11 min-w-0 items-center"
          >
            <Wordmark />
          </Link>
        </div>
        <ProfileSwitcher
          active={active}
          store={profileStore}
          onActiveChange={onActiveChange}
        />
      </header>
      <div className="min-h-[calc(100dvh-var(--nav-height))] lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
        <aside className="hidden border-r border-ink bg-blue-100 p-4 lg:block">
          <div className="sticky top-[calc(var(--nav-height)+24px)]">
            <p className="label mb-6 px-3 text-ink-muted">
              Make your next move
            </p>
            <Navigation />
            <p className="mt-12 px-3 text-body text-ink-muted">
              Your Profiles live
              <br />
              in this browser.
            </p>
          </div>
        </aside>
        <main id="content" className="min-w-0 p-4 md:p-6 xl:p-8">
          <div className="mx-auto max-w-content">
            <Suspense
              fallback={
                <p role="status" className="panel bg-bg-subtle">
                  Opening the page…
                </p>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        Active Profile: {active.name}
      </div>
    </>
  );
}
