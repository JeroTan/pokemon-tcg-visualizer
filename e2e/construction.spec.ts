import { expect, test } from "@playwright/test";

test("Draft violations link to rows, persist through saving, and clear after fixing the Deck", async ({
  page,
}, testInfo) => {
  await page.route("https://api.tcgdex.net/v2/en/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("series/tcgp") ? { sets: [] } : [],
    }),
  );
  await page.goto("./");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page.getByRole("button", { name: "Create profile" }).click();
  await page.goto("./#/decks");
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create deck" });
  await dialog.getByRole("textbox").fill("Construction checks");
  await dialog
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  const tile = page.getByRole("link", { name: /Construction checks/ });
  await expect(tile).toContainText("DRAFT · 2");
  await tile.click();
  await expect(
    page.getByRole("link", { name: "Browse All Cards" }),
  ).toHaveAttribute("href", "#/cards");
  const deckId = page.url().split("/").at(-1)!;
  // Seed only the card inventory fixture; all fixes and persistence assertions use the UI.
  await page.evaluate(async (id) => {
    const request = indexedDB.open("pokemon-tcg-visualizer");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("decks", "readwrite");
        const store = tx.objectStore("decks");
        const get = store.get(id);
        get.onsuccess = () => {
          const deck = get.result;
          const card = (
            cardId: string,
            name: string,
            qty: number,
            extra = {},
          ) => ({
            cardId,
            qty,
            snapshot: {
              id: cardId,
              name,
              category: "Trainer",
              number: "1",
              setId: "sv01",
              setName: "Scarlet & Violet",
              types: [],
              attacks: [],
              abilities: [],
              legal: { standard: true, expanded: true },
              ...extra,
            },
          });
          deck.entries = [
            card("pikachu", "Pikachu", 1, {
              category: "Pokémon",
              stage: "Basic",
            }),
            card("boss", "Boss's Orders", 5),
            card("energy", "Fire Energy", 54, {
              category: "Energy",
              energyKind: "Basic",
            }),
          ];
          store.put(deck);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }, deckId);
  await page.reload();
  await expect(page.getByText("DRAFT · 1", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 900 });
  await expect(
    page.getByRole("status").filter({
      hasText: "You have 5 copies of Boss's Orders. The limit is 4.",
    }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Show summary" }).click();
  const checks = page.getByRole("region", { name: "Deck checks" });
  const announcements = page.getByRole("status", {
    name: "Deck check updates",
  });
  await expect(announcements).toHaveAttribute("aria-live", "polite");
  await expect(checks).toHaveAttribute("aria-live", "off");
  await expect(announcements).toContainText(
    "You have 5 copies of Boss's Orders. The limit is 4.",
  );
  await expect(checks).toContainText(
    "You have 5 copies of Boss's Orders. The limit is 4.",
  );
  await page.screenshot({
    path: testInfo.outputPath("construction-draft-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  const url = page.url();
  await checks.getByRole("link", { name: "Go to Boss's Orders, Scarlet & Violet 1", exact: true }).click();
  await expect(page.locator('[data-card-id="boss"]')).toBeFocused();
  expect(page.url()).toBe(url);
  await page
    .getByRole("button", {
      name: "Decrease quantity for Boss's Orders, sv01 1",
    })
    .click();
  await expect(checks).toContainText(
    "You have 59 cards. Add 1 card to reach 60.",
  );
  await expect(announcements).toContainText(
    "You have 59 cards. Add 1 card to reach 60.",
  );
  await page.reload();
  await expect(page.getByText("DRAFT · 1", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Increase quantity for Fire Energy, sv01 1" })
    .click();
  await expect(page.getByText("VALID", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("status").filter({
      hasText: "Deck checks: Construction: No Construction violations.",
    }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Show summary" }).click();
  await expect(checks).toContainText("No Construction violations.");
  await expect(checks).toContainText("No Format legality violations.");
  await expect(announcements).toContainText("No Construction violations.");
  await expect(announcements).toContainText("No Format legality violations.");
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByText("VALID", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`construction-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.reload();
  await expect(page.getByText("VALID", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to Decks" }).click();
  await expect(tile).toContainText("VALID");
});
