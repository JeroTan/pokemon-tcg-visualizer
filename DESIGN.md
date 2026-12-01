# DESIGN.md: Pokémon TCG Visualizer

The visual source of truth for every screen. It follows the owner's neo-brutalism reference for **shape**: thick ink outlines, hard offset shadows, loud heavy type and sticker badges. For **colour**, the owner chose (2026-12-01) a **60:30:10 white/blue palette** in place of the reference's cream and pink retro colours: 60% white, 30% blue, 10% yellow accent. When a component isn't listed here, build it from the tokens and rules below rather than inventing new values. Product terms follow [GLOSSARY.md](GLOSSARY.md).

> **Bold. Playful. Readable.** It's loud on the outside and calm where people read card text and Violations.

## 1. Direction

| Keep from the reference | How it applies here |
| --- | --- |
| Ink outlines on everything | White background; every surface, control and card image sits inside a 3px navy-ink border |
| Hard offset shadows (no blur) | One shadow scale (`--shadow-sm/md/lg`), always down-right |
| Rounded panels, pill buttons | 14px panels, full-pill buttons and chips |
| Huge, heavy, tight display type | Page titles and the wordmark only. Never in card text or forms |
| Colour-blocked panels | Blue-tint panels (30%) on white (60%), with yellow (10%) for the one thing that should grab attention. Pokémon Types get their own tokens |
| Stickers and badges ("GOOD VIBES", "OMG!") | Status badges, counts and empty-state accents, tilted ±3–6° |
| Bottom "feature tile" strip with icon + caps label | Category summaries (e.g., Deck breakdown: Pokémon / Trainer / Energy) |

**Not copied:** the reference's illustrations, characters and wordmark. We use Phosphor icons and our own simple SVG stickers. The only rich imagery in the app is the official card art from TCGdex.

**Anti-patterns:** blurred or soft shadows, gradients, glassmorphism, thin 1px grey borders, grey-on-grey text, white text on mid-tone colour, emoji as icons, more than one tilted sticker per panel, and decoration inside card text.

## 2. Tokens

Define these as CSS variables on `:root` (in `src/styles/tokens.css`) and map them into Tailwind's theme. Components use tokens only, never raw hex.

### 2.1 Colour

| Token | Hex | Use |
| --- | --- | --- |
**60:30:10 budget.** About 60% of any screen is white (`--bg`, `--surface`). About 30% is blue: the sidebar, nav accents, panels and active states. About 10% is the yellow `--accent`: the primary call to action, the focus halo, stickers and selected chips. If a screen starts to look yellow or saturated-blue overall, pull back to white.

| Token | Hex | Role | Text on it |
| --- | --- | --- | --- |
| `--bg` | `#FFFFFF` | **60%** App background | ink |
| `--bg-subtle` | `#F2F6FF` | Recessed areas, table stripes, skeletons, image placeholders | ink / ink-muted (8.1:1) |
| `--surface` | `#FFFFFF` | Panels, inputs, dialogs, cards | ink |
| `--ink` | `#0B1B3A` | Navy ink: text, borders, hard shadows, icons | — |
| `--ink-muted` | `#3D4B66` | Secondary text (8.8:1 on white) | — |
| `--blue-100` | `#DCE7FF` | **30%** Sidebar, default feature panels, Learning Cards | ink (13.7:1) |
| `--blue-200` | `#B9D0FF` | **30%** Second panel tint, hover fill, info chips | ink (11.0:1) |
| `--blue-300` | `#8CB2FF` | **30%** Strong panel tint, Format badge | ink (8.1:1) |
| `--blue-600` | `#1F5FE0` | **30%** Active nav pill, secondary-strong actions, links, wordmark mark | **white** (5.6:1) |
| `--blue-700` | `#1A4FBF` | Pressed/hover of `--blue-600` | **white** (7.2:1) |
| `--accent` | `#FFCB05` | **10%** Primary call to action, focus halo, stickers, selected chips, avatar | ink (11.2:1) |
| `--success` | `#7FD18B` | "Valid" status | ink (9.3:1) |
| `--danger` | `#D93A2B` | Destructive buttons | **white** (4.6:1) |
| `--danger-soft` | `#FFD9D4` | Error panels, Violation rows, invalid-field tint | ink (13.1:1) |
| `--focus` | `--ink` outline + `--accent` halo | Focus ring (see §3) | — |

**Text rule:** use `--ink` on every fill except `--blue-600`, `--blue-700` and `--danger`, which take white text. Contrast ratios are listed above, and every pairing passes WCAG AA. Components use the role tokens and never raw hex. Retired tokens: `--paper`, `--paper-2`, `--pink`, `--orange`, `--teal`, `--yellow`, `--blue`, `--green`, `--red`.

**Pokémon Type tokens** (chips, Energy symbols and filter pills; ink text, plus an icon or letter so colour is never the only signal):

| Type | Token | Hex |
| --- | --- | --- |
| Grass | `--type-grass` | `#8FCB5B` |
| Fire | `--type-fire` | `#F28A3C` |
| Water | `--type-water` | `#6FB6EA` |
| Lightning | `--type-lightning` | `#F9D648` |
| Psychic | `--type-psychic` | `#C99AE0` |
| Fighting | `--type-fighting` | `#D9925B` |
| Darkness | `--type-darkness` | `#5A6676` (white text, 5.8:1) |
| Metal | `--type-metal` | `#B9C0C8` |
| Dragon | `--type-dragon` | `#D2B24A` |
| Fairy | `--type-fairy` | `#F4B3D6` |
| Colorless | `--type-colorless` | `#E9E2D2` |

### 2.2 Typography

| Role | Font | Weight | Size / line-height | Notes |
| --- | --- | --- | --- | --- |
| Display (wordmark, page H1) | **Archivo Black** | 400 (it's black by design) | `clamp(2.25rem, 6vw, 4.5rem)` / 0.95 | Uppercase, `letter-spacing: -0.02em`. Max one per screen |
| Heading H2/H3 | **Space Grotesk** | 700 | 1.75rem / 1.15, 1.25rem / 1.2 | Uppercase allowed for panel titles |
| Body | **Space Grotesk** | 400/500 | 1rem / 1.55 | Never below 16px for reading text |
| Label / nav / button | **Space Grotesk** | 700 | 0.875rem / 1.2, uppercase, `letter-spacing: 0.04em` | Buttons, chips, sidebar items |
| Numbers (counts, quantities) | Space Grotesk | 700 | — | `font-variant-numeric: tabular-nums` |

Load from Google Fonts with `display=swap`: `family=Archivo+Black&family=Space+Grotesk:wght@400;500;700`. Fallback stack: `system-ui, sans-serif`.

### 2.3 Shape, border and shadow

| Token | Value |
| --- | --- |
| `--border-w` | `3px` (2px allowed only inside dense lists and chips) |
| `--radius-sm` | `8px` (inputs, chips' inner elements, card images) |
| `--radius-md` | `14px` (panels, tiles, dialogs) |
| `--radius-pill` | `999px` (buttons, chips, badges, search field) |
| `--shadow-sm` | `2px 2px 0 0 var(--ink)` |
| `--shadow-md` | `4px 4px 0 0 var(--ink)` |
| `--shadow-lg` | `6px 6px 0 0 var(--ink)` (dialogs, hovered tiles) |

### 2.4 Spacing, layout and layers

- Spacing scale (4px base): `4, 8, 12, 16, 24, 32, 48, 64`. Panel padding is 16 (mobile) or 24 (≥768). The page gutter is 16 on mobile and 24/32 on larger screens.
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Content max width is `1280px`.
- z-index: base `0`, sticky nav `20`, dropdown/popover `40`, dialog `50`, toast `60`.

### 2.5 Motion

| Token | Value | Use |
| --- | --- | --- |
| `--dur-press` | `90ms` | Press-in |
| `--dur-quick` | `160ms` | Hover lift, chip toggle |
| `--dur-panel` | `220ms` | Dialog, popover and drawer enter (exit at 150ms) |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` | Enter |
| `--ease-snap` | `cubic-bezier(.3,1.4,.5,1)` | Sticker pop and quantity bump (small overshoot) |

Animate only `transform` and `opacity`. Under `prefers-reduced-motion: reduce`, durations become `0ms` and stickers don't wobble; the final state shows immediately.

## 3. Interaction states (applies to every pressable element)

| State | Treatment |
| --- | --- |
| Rest | Fill + 3px ink border + `--shadow-md` |
| Hover (pointer only) | `translate(-1px,-1px)` + `--shadow-lg` |
| Pressed | `translate(2px,2px)` + `--shadow-sm` (the element "pushes into" the page) |
| Focus-visible | 3px ink outline at 3px offset **plus** a yellow halo (`box-shadow: 0 0 0 6px var(--accent)`). It goes on the visible control shape: for a composite control such as a pill search field, style the wrapper with `:focus-within` and suppress the inner input's own outline, so the ring follows the pill's radius and never spills outside it |
| Selected / active | `--blue-600` fill with white text (nav, toggles) or `--accent` fill (chips), with `aria-current`/`aria-pressed` |
| Disabled | `opacity: .45`, no shadow, `cursor: not-allowed`, native `disabled` |
| Loading | Label stays and a spinner icon is added; the button is disabled and the width doesn't change |

Transforms never change layout bounds. `cursor: pointer` goes on every clickable element. Minimum target size is 44×44px.

## 4. App shell

```
┌──────────────────────────────────────────────────────────────┐
│ [≡] POKÉ·TCG VISUALIZER         (search)       [● Ash   ▾]   │  ← Nav bar: surface, 3px bottom border, sticky
├──────────────┬───────────────────────────────────────────────┤
│  INVENTORY ◀ │  PAGE TITLE (Archivo Black)        [sticker]  │
│  ALL CARDS   │  ┌──────────── panel ─────────────┐ ┌───────┐ │
│  DECKS       │  │                                │ │ side  │ │
│  HOW TO      │  │                                │ │       │ │
│              │  └────────────────────────────────┘ └───────┘ │
│  (blue-100)  │  [tile][tile][tile][tile]  ← feature strip    │
└──────────────┴───────────────────────────────────────────────┘
```

- **Nav bar:** 64px tall and sticky. The wordmark is on the left (Archivo Black, ~22px, with a small Poké-style circle mark built from our own SVG). The Profile control is **always top-right**. On mobile a menu button on the left opens the sidebar as a drawer.
- **Sidebar:** 240px wide on `--blue-100` with a 3px right border. Items are full-width pills on `--surface` with a Phosphor icon + uppercase label; the active item gets a `--blue-600` fill, white text, a shadow and `aria-current="page"`. Order: Inventory (`Archive`, the Profile's owned Cards), All Cards (`Cards`, the whole Catalog), Decks (`Stack`), How to (`BookOpenText`). Below `lg` it becomes a left drawer with a scrim, `Esc` to close and focus returned to the menu button.
- **Main:** a skip link ("Skip to content") is the first focusable element. On route change, focus moves to the page `<h1>`.

## 5. Components

Each component lists its anatomy, the tokens it uses and any rules specific to it. Build them on shadcn/ui primitives (Radix) and restyle them with these tokens.

### Foundations
- **Panel:** `--surface` or a colour fill, 3px border, `--radius-md`, `--shadow-md`. An optional header strip has an uppercase H3 and a right-aligned action. Colour panels hold ink text only.
- **Feature tile:** a small panel with an icon in a 40px ink-bordered circle and a two-line uppercase label (like the reference's bottom strip). Used for summaries and counts.
- **Sticker:** our own SVG starburst, circle or rounded tag with a 3px border, `--accent` fill (or `--blue-200` for low-emphasis ones), uppercase 700 label, rotated −6° to 6°. Decorative ones are `aria-hidden`; any that carry info (e.g., "DRAFT") also need text the screen reader gets.
- **Divider:** a 3px ink line, or a dashed 2px line inside dense lists.

### Actions
- **Button:** a pill, min height 44px, 16–20px horizontal padding, uppercase label, optional leading icon. Variants:
  - `primary`: `--accent` (yellow, ink text). One per screen. This is the 10%.
  - `secondary`: `--surface`.
  - `strong`: `--blue-600` with white text, for in-panel actions that need weight without competing with the primary.
  - `destructive`: `--danger` with white text, always with a trash icon, and kept apart from primary actions.
  - `ghost`: no fill or shadow until hover. Toolbars only.
- **Icon button:** a 44px circle with a 3px border and `aria-label`. Used for the menu, close and quantity ±.
- **Quantity stepper:** `[−] 4 [+]` in one pill. The number is tabular and 700 weight, and bumps with `--ease-snap` when it changes. The minus button turns into a trash icon at 1. Holding a button doesn't auto-repeat. Keyboard: arrows and buttons; the value is announced through `aria-live="polite"`.

### Inputs
- **Text field:** a visible label above it (uppercase label style), an input with `--surface` fill, 3px border, `--radius-sm`, 44px tall and 16px text. Helper text sits below in `--ink-muted`. Errors show below the field with a `WarningCircle` icon + message, linked through `aria-describedby` and `role="alert"`, plus a `--danger` 3px border and `--danger-soft` fill.
- **Search field:** a pill with a leading `MagnifyingGlass` icon and a clear (×) button once it has text. It's debounced (250ms).
- **Filter chip / toggle pill:** a pill with a 2px border; off it's `--surface`, on it's `--accent` + `aria-pressed`. Type chips use the type token as their fill. When there are many, they wrap instead of scrolling sideways, and a "+N more" disclosure button reveals the rest.
- **Select:** a shadcn Select with a pill trigger and a popover list in a panel style.
- **Profile switcher (combobox):** the trigger is a pill showing an avatar circle (initial on `--accent`), the name and `CaretDown`. The popover holds a search input that filters as you type, then the Profile list (current one marked with `Check` + `aria-selected`), then a divider, then a `+ Create profile` item. It follows the ARIA combobox pattern (arrow keys, `Enter`, `Esc`) and shows "No profiles match" when nothing matches.

### Overlays and feedback
- **Dialog:** a panel with `--shadow-lg`, max width 480px, a title in H2 style, a close icon button and a `--scrim` of navy ink at 55% (`rgba(11,27,58,.55)`). It enters with scale .96→1 + fade and traps focus. `Esc` closes it and focus returns to whatever opened it.
- **Confirm dialog (destructive):** the title names the object ("Delete deck 'Lugia Box'?"). The `destructive` button is on the right and the `secondary` Cancel button gets initial focus.
- **Create profile prompt:** on first run it's a full-screen white page with the form in a `--blue-100` panel (not a dismissible dialog) with a big Archivo Black "WHO'S PLAYING?", a single name field and a primary "Create profile" button.
- **Toast:** a small panel at the bottom-right (bottom-center on mobile) with `aria-live="polite"`. It disappears after 4s and has an Undo action for removals.
- **Tooltip:** an ink-filled bubble with `--surface` text. It appears on hover and keyboard focus and is never the only place information lives.
- **Skeleton:** `--bg-subtle` blocks with a 2px dashed border and a gentle opacity pulse (none under reduced motion). Skeletons reserve the final size.
- **Empty state:** a panel with a sticker, a one-line heading, one sentence and one action (e.g., "No decks yet" → "Create deck").
- **Error state:** a `--danger-soft` panel with a `WarningOctagon` icon, the cause in plain words and a "Try again" button.

### All Cards, Card page and Inventory
- **Card tile:** the official card image (aspect ratio 63:88, `--radius-sm`) inside a 3px-bordered surface frame with `--shadow-md`. Below the image: the Card Name (700, up to 2 lines), set code + number (muted, tabular) and a row of Type chips. Hover lifts it; on focus it gets the focus ring. Activating it opens the **Card page**. An `Add` icon button (top-right) appears whenever there's a deck to add to. **Ownership state** (All Cards only): an owned tile shows its art in full colour plus an `OWNED · N` chip (`--blue-200`, `Archive` icon); a not-owned tile shows its art **greyed out** (see §7) plus a `NOT OWNED` chip (`--bg-subtle`, `Circle` icon), so the state never depends on colour alone. Images are lazy-loaded with explicit width and height and use the alt text "{Card Name}, {set} {number}".
- **Card grid:** responsive columns (2 → 3 → 4 → 6) with a 16px gap, virtualized for large lists, and keeps its scroll position on Back.
- **Filter bar:** the search field + Category toggle pills (Pokémon / Trainer / Energy) + Type chips + Set select + a result count ("1,248 cards", `aria-live`). It's sticky under the nav on desktop and collapses into a "Filters" drawer on mobile.
- **Breadcrumbs:** `nav aria-label="Breadcrumb"` holding an `ol`. Items are uppercase label-style links separated by `CaretRight` (`aria-hidden`); the last item is plain text with `aria-current="page"`. The Card page trail is **All Cards › {Set name} › {Card Name}** (How to topic pages use **How to › {Topic}**), where the set crumb opens All Cards filtered to that set. Long names truncate with an ellipsis and the full text in `title`. On mobile only the parent crumb is shown, as a "‹ {Set name}" back link.
- **Card page** (replaces the Card detail dialog): a full page reached from All Cards or Inventory, deep-linkable, with breadcrumbs above the H1 (Card Name).
  - Desktop, two columns: the large image on the left (greyed out when not owned) and, on the right, the category / stage / Type chips, a `dl` of set, number, rarity, Regulation Mark and Format Legality badges, then two panels.
  - **In your Inventory** panel (`--blue-100`): an "I own" quantity stepper (0–99; 0 removes the Card from the Inventory), saved immediately with a polite live announcement.
  - **Add to deck** panel: a deck select plus a quantity stepper.
  - **View mode** toggle (shown only when the Card is not owned): a toggle pill labelled "Show in colour" (`aria-pressed`, `Eye` / `EyeSlash` icon) that removes the grey treatment for this page only. It resets on leaving the page, and it never changes the Owned Quantity.
  - Mobile: a single column with the image first.
- **Inventory page:** the same grid, filter bar and tiles as All Cards, limited to owned Cards. Every tile is in colour with an `OWNED · N` chip. The header shows totals ("312 Cards · 148 printings"). Empty state: "Your Inventory is empty" → "Browse All Cards".

### Decks
- **Deck tile (list):** a panel showing the name (H3), a Format badge, a status badge, the total `n/60` (tabular) and a mini breakdown of Pokémon / Trainer / Energy counts. The whole tile is the link; Rename and Delete are in an overflow (`DotsThreeVertical`) menu.
- **Deck editor:** two columns on desktop. The **left** side is the deck list grouped by Card Category, each row showing a small image, name, set # and a stepper. The **right** side is a sticky summary panel: the `n/60` count as a large number, the category feature tiles, the Format select and the Violation list. On mobile the summary is a collapsible top panel.
- **Status badge:** a pill. `VALID` uses `--success` + a `CheckCircle` icon. `DRAFT` uses `--accent` + a `PencilSimple` icon and shows its Violation count ("DRAFT · 3"). Never colour alone.
- **Wishlist badge:** shown next to the status badge when the Deck has Missing Copies: a `--blue-200` pill with a `Heart` icon, "WISHLIST · 7 missing". It's independent of VALID/DRAFT.
- **Ownership in the Deck editor:** each row shows "Own 2 / 4" (tabular). Missing Copies show as a `--danger-soft` chip, "2 missing". The summary panel lists the total Missing Copies and links to a "Cards to collect" list. Missing Copies are information, never a Violation.
- **Add cards panel (Deck editor):** adds Cards without leaving the Deck.
  - **Layout:** on `xl` it's a third column, or a right-side panel that replaces the Summary column while open, toggled by an "Add cards" button in the editor header. Below `xl` it's a full-screen sheet (Dialog) opened by the same button. Focus goes to its search field on open and returns to the button on close.
  - **Search:** the same search and filters as All Cards (the shared filter shell), compact. It searches **All Cards by default**, with a "My Inventory only" toggle pill (`aria-pressed`) that searches the Inventory's stored snapshots offline instead. A "Legal in {Format}" toggle hides Cards that aren't legal in the Deck's Format (it uses the same reprint-aware legality).
  - **Results:** compact rows (small image, Card Name, set and number, Type chips, `OWNED · N` or `NOT OWNED`, and "In deck: N"), each with a **− / +** stepper that changes the Deck quantity immediately (polite announcement "Added Boss's Orders, now 3 in deck"). Rows are virtualized and server-paged like All Cards. A Card's name links to its Card page.
  - **Drag and drop (desktop pointer only, an enhancement):** a result row has a drag handle (`DotsSixVertical`). Dragging it over the "Cards in this Deck" list highlights the list (dashed `--blue-600` outline, `--blue-100` fill) and dropping adds 1 copy. Every drag action has the **+** button as its single-pointer and keyboard alternative (WCAG 2.5.7), and keyboard users never need drag. Under reduced motion there's no drag preview animation. Touch devices don't start drags (scrolling wins), so they use +/−.
  - **Feedback:** the deck list, `n/60`, Deck checks, and the Wishlist and Draft badges update live as Cards are added.
- **Format badge:** a pill with a 2px border, `STANDARD` or `EXPANDED`.
- **Violation list:** grouped under "Construction" and "Format legality" (H3 each). Each item has a `WarningCircle` icon, a plain sentence ("You have 5 copies of Boss's Orders. The limit is 4.") and a link that jumps to the card row it's about. The list sits in a `role="status"` region announced when it changes. Below it, a "Rules source: … · effective {date}" line is shown in `--ink-muted`.

### How to
- **Learning Card (overview tile):** a blue-tint panel (topics rotate through `--blue-100`, `--blue-200` and `--blue-300`; white for the hero tile), an icon in a circle, an uppercase H2 title (H3 size), the 1–3 sentence summary, and a "Read more" link styled as a secondary button (`CaretRight`), whose accessible name includes the topic ("Read more about Energy"). It navigates to the topic page. Nothing expands in place. The tile keeps no "Official rules" link (that lives on the topic page), so tiles stay compact and rows don't leave empty gaps.
- **Topic page** (`#/how-to/:topicId`): a standalone page that reuses the shared Breadcrumbs component with the trail **How to › {Topic title}** (mobile: a "‹ How to" back link), an H1 with the topic title, the icon and sticker, then the full explanation in a single readable column (max ~70ch) on `--surface`, in panels per section (paragraphs and bullet lists from the content data). Then the "Official rules" link (`ArrowSquareOut`, new tab, "(opens in new tab)" label) and the muted "Source: …" line (on white, so `--ink-muted` passes). At the bottom, "‹ Previous topic" and "Next topic ›" links in topic order, both named with their topic. Focus moves to the H1 on arrival, and the page title is "{Topic} · How to". An unknown topic id shows a "Topic not found" panel with a link back to How to.
- **Topic grid:** a 1 → 2 → 3 column grid laid out like a bento, with Core Mechanics as the wide hero tile.

## 6. Accessibility (non-negotiable)

- Text contrast is at least 4.5:1 (all token pairings above are chosen for ink text). Borders and icons that carry meaning are at least 3:1.
- Keyboard: every control is reachable in visual order, with no keyboard traps outside dialogs and a skip link. The focus ring (§3) is never removed.
- Every icon-only control has an `aria-label`. Decorative icons and stickers are `aria-hidden="true"`.
- Status (Valid/Draft, legality, selected) always pairs colour with an icon and text.
- Live regions: the result count, Violation changes, quantity changes and toasts use `aria-live="polite"`.
- Forms: visible labels, errors next to the field, focus moves to the first invalid field when submitting fails.
- Respect `prefers-reduced-motion`. Pages work at 200% zoom and 375px width with no horizontal scroll.

## 7. Iconography and imagery

- **Icons:** Phosphor (`@phosphor-icons/react`), **Bold** weight, sizes 20 (inline), 24 (buttons) and 32 (feature tiles). Use one weight everywhere.
- **Card images:** use TCGdex image URLs (`/high.webp` for detail, `/low.webp` for the grid) and keep their art untouched: no overlays on the artwork and no filters, with one exception. **Not-owned Cards** in All Cards and on the Card page are greyed out with `filter: grayscale(1); opacity: .6` on the image only (never the tile frame or text), and the Card page view-mode toggle removes it. If an image is missing, show a `--bg-subtle` placeholder with the Card Name and a `Cards` icon.
- **Stickers and marks:** use our own simple SVG shapes in `src/assets/stickers/`. No characters or illustrations copied from the reference, and no official Pokémon logos.

## 8. Theme scope

Light (white/blue) theme only for v1. Tokens are semantic so a dark theme can be added later without touching components.

## 9. Implementation notes (React + Tailwind + shadcn/ui)

- `tokens.css` holds the variables; `tailwind.config` maps the role tokens (`colors.bg`, `colors.surface`, `colors.ink`, `colors.blue.100–700`, `colors.accent`, `colors.success`, `colors.danger`, `colors.type.*`), `borderWidth.DEFAULT = 3px`, `boxShadow.brutal-sm/md/lg`, `borderRadius.panel/pill` and `fontFamily.display/sans`.
- One `brutal` utility layer (`.brutal-press`) carries the rest/hover/pressed transforms, so components don't re-implement them.
- shadcn components are restyled in `src/components/ui/*`. Feature components live in `src/features/<area>/` and only use the primitives in `ui/`.
- Before calling any screen done, check it at **375 / 768 / 1024 / 1440**, with keyboard only and with reduced motion on.
