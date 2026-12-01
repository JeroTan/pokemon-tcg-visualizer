import { BookOpenText, Cards, Sparkle, Stack } from "@phosphor-icons/react";

const pages = {
  inventory: {
    title: "Inventory",
    eyebrow: "The Catalog, at your fingertips",
    heading: "A whole world of Cards.",
    description:
      "The Catalog is coming soon. This is where you’ll discover Cards and find your next favourite.",
    icon: Cards,
    color: "bg-blue-100",
    sticker: "Coming soon",
  },
  decks: {
    title: "Decks",
    eyebrow: "Your ideas start here",
    heading: "Room for your next big idea.",
    description:
      "Your Decks will live here, kept under your Active Profile. Deck building is coming soon.",
    icon: Stack,
    color: "bg-blue-200",
    sticker: "Fresh start",
  },
  "how-to": {
    title: "How to",
    eyebrow: "A little knowledge. A big play.",
    heading: "Learn one move at a time.",
    description:
      "Learning Cards are coming soon, with the core mechanics and Card Categories explained simply.",
    icon: BookOpenText,
    color: "bg-blue-300",
    sticker: "Stay curious",
  },
};

export function PlaceholderPage({ page }: { page: keyof typeof pages }) {
  const {
    title,
    eyebrow,
    heading,
    description,
    icon: Icon,
    color,
    sticker,
  } = pages[page];
  return (
    <>
      <p className="label mb-4 mt-4 text-ink-muted">{eyebrow}</p>
      <h1 id="page-title" tabIndex={-1} className="mb-8 w-fit max-w-full">
        {title}
      </h1>
      <section
        className={`panel ${color} relative flex min-h-[320px] flex-col items-start justify-between gap-8`}
      >
        <div className="flex w-full items-center justify-between gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-pill border border-ink bg-surface shadow-brutal-sm">
            <Icon size={32} aria-hidden="true" />
          </span>
          <span className="sticker label">{sticker}</span>
        </div>
        <div className="max-w-[640px]">
          <h2 className="mb-4">{heading}</h2>
          <p className="text-body">{description}</p>
        </div>
      </section>
      <div className="panel mt-6 flex items-center gap-4 bg-surface">
        <Sparkle size={32} className="shrink-0" aria-hidden="true" />
        <p className="text-body">
          A place to explore, build and learn. One Profile at a time.
        </p>
      </div>
    </>
  );
}
