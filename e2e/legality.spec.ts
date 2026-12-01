import { expect, test } from "@playwright/test";
import fixtures from "../src/features/catalog/fixtures/legality-cards.json" with { type: "json" };
import pocket from "../src/features/catalog/fixtures/pocket-series.json" with { type: "json" };

test("Standard accepts an old Boss's Orders via reprint, flags a G-only Card, and Expanded clears it", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.route("https://api.tcgdex.net/v2/en/**", (route) => {
    const url = new URL(route.request().url());
    const id = decodeURIComponent(url.pathname.split("/").at(-1)!);
    const data =
      id === "tcgp"
        ? pocket
        : id === "cards"
          ? Object.values(fixtures)
              .filter((c) =>
                url.searchParams.get("name")?.toLowerCase().includes("orders")
                  ? c.name.toLowerCase().includes("orders")
                  : !c.name.toLowerCase().includes("orders"),
              )
              .map((c) => ({ id: c.id, name: c.name, localId: c.localId }))
          : fixtures[id as keyof typeof fixtures];
    return route.fulfill({ json: data });
  });
  await page.goto("./");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page.getByRole("button", { name: "Create profile" }).click();
  await page.goto("./#/decks");
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create deck" });
  await dialog.getByRole("textbox").fill("Format checks");
  await dialog
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  await page.getByRole("link", { name: /Format checks/ }).click();
  const deckId = page.url().split("/").at(-1)!;
  // Seed the persisted Deck fixture; all checks, Format changes and refreshes use the UI.
  await page.evaluate(
    async ({ id, cards }) => {
      const request = indexedDB.open("pokemon-tcg-visualizer");
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("decks", "readwrite");
        const store = tx.objectStore("decks");
        const get = store.get(id);
        get.onsuccess = () => {
          const deck = get.result;
          deck.entries = Object.values(cards)
            .filter((c) => c.id !== "me01-114")
            .map((c) => ({
              cardId: c.id,
              qty: 1,
              snapshot: {
                ...c,
                category: c.category === "Pokemon" ? "Pokémon" : c.category,
                name: c.id === "swsh4.5-58" ? "Boss's Orders" : c.name,
                subtitle: c.id === "swsh4.5-58" ? "Lysandre" : undefined,
                number: c.localId,
                setId: c.set.id,
                setName: c.set.name,
                types: "types" in c ? c.types : [],
                attacks: "attacks" in c ? c.attacks : [],
                abilities: [],
              },
            }));
          deck.entries.push({
            cardId: "energy-1",
            qty: 58,
            snapshot: {
              id: "energy-1",
              name: "Fire Energy",
              category: "Energy",
              energyKind: "Basic",
              number: "1",
              setId: "energy",
              setName: "Energy",
              types: [],
              attacks: [],
              abilities: [],
              legal: { standard: true, expanded: true },
              updated: "2026-08-20",
            },
          });
          store.put(deck);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    },
    { id: deckId, cards: fixtures },
  );
  await page.reload();
  await page.setViewportSize({ width: 1440, height: 1000 });
  const checks = page.getByRole("region", { name: "Deck checks" });
  const announcements = page.getByRole("status", {
    name: "Deck check updates",
  });
  await expect(announcements).toContainText("L1/L2:");
  await expect(announcements).not.toContainText("L1/L2: Boss's Orders");
  await expect(checks).toContainText("L1/L2:");
  await expect(checks).not.toContainText("L1/L2: Boss's Orders");
  const legality = checks.locator("div.space-y-3").filter({
    has: page.getByRole("heading", { name: "Format legality", exact: true }),
  });
  await expect(legality.getByRole("listitem")).toHaveCount(1);
  await expect(legality).toContainText("sv01-081");
  await expect(page.getByText(/Standard 2026 rotation/)).toContainText(
    "effective 2026-04-10 · Banned list read 2026-12-01 · Card data updated",
  );
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (width === 375)
      await page.getByRole("button", { name: "Show summary" }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`legality-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.getByRole("combobox", { name: /^Format/ }).click();
  await page.getByRole("option", { name: "Expanded" }).click();
  await expect(legality).toContainText("No Format legality violations.");
  await expect(announcements).toContainText("No Format legality violations.");
  await expect(page.getByText("VALID", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("VALID", { exact: true })).toBeVisible();
  await page.goto("./#/cards/card/swsh4.5-58");
  await expect(page.getByText("Standard: Legal via me01-114")).toBeVisible();
  await expect(page.getByText(/Legal via reprint:/)).toBeVisible();
  expect(errors).toEqual([]);
});
