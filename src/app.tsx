import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { IconContext, WarningOctagon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { CreateProfileForm } from "@/features/profiles/create-profile-form";
import { profileStore, type Profile } from "@/features/profiles/profile-store";
import { Wordmark } from "@/features/shell/wordmark";
const AppShell = lazy(() =>
  import("@/features/shell/app-shell").then((module) => ({
    default: module.AppShell,
  })),
);
const DecksPage = lazy(() =>
  import("@/features/decks/decks-page").then((module) => ({
    default: module.DecksPage,
  })),
);
const DeckEditor = lazy(() =>
  import("@/features/decks/deck-editor").then((module) => ({
    default: module.DeckEditor,
  })),
);
const StyleguidePage = lazy(() =>
  import("@/features/styleguide/styleguide-page").then((module) => ({
    default: module.StyleguidePage,
  })),
);
const HowToPage = lazy(() =>
  import("@/features/how-to/how-to-page").then((module) => ({
    default: module.HowToPage,
  })),
);
const TopicPage = lazy(() =>
  import("@/features/how-to/topic-page").then((module) => ({
    default: module.TopicPage,
  })),
);

// Catalog routes stay independent of the Decks routes and storage schema.
const CatalogQueryProvider = lazy(() =>
  import("@/features/catalog/catalog-cache").then((module) => ({
    default: module.CatalogQueryProvider,
  })),
);
import { CatalogSkeleton } from "@/features/catalog/catalog-loading";
import { InventoryEntry } from "@/features/catalog/inventory-entry";
const InventoryPage = lazy(() =>
  import("@/features/inventory/inventory-page").then((module) => ({
    default: module.InventoryPage,
  })),
);
const AllCardsPage = lazy(() => import("@/features/catalog/all-cards-page"));
const CardPage = lazy(() => import("@/features/catalog/card-page"));

export function App() {
  return <AppContent />;
}

function RouteTitle() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const title =
      (
        {
          "/inventory": "Inventory",
          "/cards": "All Cards",
          "/decks": "Decks",
          "/how-to": "How to",
          "/styleguide": "Styleguide",
        } as Record<string, string>
      )[pathname] ??
      (pathname.startsWith("/cards/card/")
        ? "Card"
        : pathname.startsWith("/how-to/")
          ? "How to"
          : pathname.startsWith("/decks/")
            ? "Decks"
            : "Inventory");
    document.title = `${title} | Poké·TCG Visualizer`;
  }, [pathname]);
  return null;
}

function AppContent() {
  const [active, setActive] = useState<Profile>();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    profileStore
      .getActive()
      .then((profile) => {
        if (current) {
          setActive(profile);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (current) {
          setError(true);
          setLoaded(true);
        }
      });
    return () => {
      current = false;
    };
  }, [attempt]);

  return (
    <IconContext.Provider value={{ weight: "bold" }}>
      {!loaded ? (
        <main className="grid min-h-dvh place-items-center p-6">
          <p role="status" className="panel bg-surface">
            Opening your Profiles…
          </p>
        </main>
      ) : error ? (
        <main className="grid min-h-dvh place-items-center p-6">
          <section className="panel max-w-[480px] space-y-4 bg-danger-soft">
            <WarningOctagon size={32} aria-hidden="true" />
            <h1 className="text-h2 font-sans font-bold">
              Profiles could not be opened
            </h1>
            <p>Check that browser storage is available, then try again.</p>
            <Button
              onClick={() => {
                setError(false);
                setLoaded(false);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </section>
        </main>
      ) : !active ? (
        <main className="mx-auto flex min-h-dvh max-w-content flex-col px-4 py-6 md:px-8">
          <Wordmark />
          <div className="mx-auto my-auto w-full max-w-[640px] py-12">
            <p className="label mb-6">Your Cards. Your ideas. Your space.</p>
            <h1 className="mb-8">
              Who's
              <br />
              playing?
            </h1>
            <div className="panel bg-blue-100">
              <h2 className="mb-3">First, make it yours.</h2>
              <p className="mb-6">
                Create a local Profile to get started. Your Profiles stay in
                this browser.
              </p>
              <CreateProfileForm store={profileStore} onCreated={setActive} />
            </div>
          </div>
        </main>
      ) : (
        <Suspense
          fallback={
            <p role="status" className="panel bg-bg-subtle">
              Opening your Cards…
            </p>
          }
        >
          <CatalogQueryProvider>
            <HashRouter>
              <RouteTitle />
              <Routes>
                <Route
                  element={
                    <AppShell active={active} onActiveChange={setActive} />
                  }
                >
                  <Route index element={<Navigate to="/inventory" replace />} />
                  {/* Catalog and legacy Inventory routes (issue #12). */}
                  <Route
                    path="inventory"
                    element={<InventoryPage profileId={active.id} />}
                  />
                  <Route
                    path="inventory/card/:id"
                    element={<InventoryEntry />}
                  />
                  <Route
                    path="cards"
                    element={
                      <Suspense fallback={<CatalogSkeleton />}>
                        <AllCardsPage profileId={active.id} />
                      </Suspense>
                    }
                  />
                  <Route
                    path="cards/card/:id"
                    element={
                      <Suspense fallback={<CatalogSkeleton />}>
                        <CardPage profileId={active.id} />
                      </Suspense>
                    }
                  />
                  {/* End Catalog routes. */}
                  {/* Deck management routes (issue #4). */}
                  <Route path="decks" element={<DecksPage active={active} />} />
                  <Route
                    path="decks/:deckId"
                    element={<DeckEditor active={active} />}
                  />
                  {/* End deck management routes. */}
                  {/* How to — Learning Cards (issue #9). */}
                  <Route path="how-to" element={<HowToPage />} />
                  <Route path="how-to/:topicId" element={<TopicPage />} />
                  {/* End How to routes. */}
                  <Route path="styleguide" element={<StyleguidePage />} />
                  <Route
                    path="*"
                    element={<Navigate to="/inventory" replace />}
                  />
                </Route>
              </Routes>
            </HashRouter>
          </CatalogQueryProvider>
        </Suspense>
      )}
    </IconContext.Provider>
  );
}
