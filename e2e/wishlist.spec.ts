import { expect, test, type Page } from "@playwright/test";
import bossDetail from "../src/features/catalog/fixtures/boss-detail.json" with { type: "json" };
import sets from "../src/features/catalog/fixtures/sets.json" with { type: "json" };

async function mockCatalog(page: Page) {
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.route("https://api.tcgdex.net/v2/en/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      json: path.endsWith("/series/tcgp")
        ? { sets: [] }
        : path.endsWith("/sets")
          ? sets
          : path.endsWith("/cards/swsh2-154")
            ? { ...bossDetail, legal: { standard: true, expanded: true } }
            : [],
    });
  });
}
async function setOwned(page: Page, qty: number) {
  const input = page.getByRole("spinbutton", { name: "I own" });
  await expect(input).toBeEnabled();
  await input.fill(String(qty));
  await input.press("Enter");
  await expect(
    page.getByText(`Saved: you own ${qty} copies of Boss's Orders.`, {
      exact: true,
    }),
  ).toBeVisible();
}

test("Wishlist derives per Profile, clears after Card-page changes and refreshes on returning from another tab", async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockCatalog(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("./#/decks");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create deck" });
  await dialog.getByRole("textbox").fill("Wishlist Deck");
  await dialog
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  await page.goto("./#/cards/card/swsh2-154");
  await setOwned(page, 2);
  const qty = page.getByRole("spinbutton", {
    name: "Quantity for Boss's Orders, swsh2 154",
  });
  await qty.fill("4");
  await qty.press("Enter");
  await page.getByRole("button", { name: "Add to deck", exact: true }).click();
  await expect(
    page.getByRole("status", { name: "Deck notification" }),
  ).toContainText("Added 4 × Boss's Orders to Wishlist Deck.");
  await page.goto("./#/decks");
  const tile = page.getByRole("link", { name: /Wishlist Deck/ });
  await expect(tile).toContainText("WISHLIST · 2 missing");
  await expect(tile).toContainText("DRAFT · 2");
  await tile.click();
  const deckUrl = page.url();
  const row = page.locator('[data-card-id="swsh2-154"]');
  await expect(row.getByText("Own 2 / 4", { exact: true })).toBeVisible();
  await expect(row.getByText("2 missing", { exact: true })).toBeVisible();
  await expect(
    page.getByText("WISHLIST · 2 missing", { exact: true }),
  ).toBeVisible();
  const announcements = page.getByRole("status", {
    name: "Deck check updates",
  });
  await expect(announcements).toContainText("Missing Copies: 2");
  const collect = page.getByRole("list", { name: "Cards to collect" });
  await expect(
    collect.getByRole("link", {
      name: /Boss's Orders.*Rebel Clash.*#154.*2 missing/,
    }),
  ).toHaveAttribute("href", "#/cards/card/swsh2-154");
  await expect(
    page.getByRole("region", { name: "Deck checks" }),
  ).not.toContainText(/missing|wishlist/i);
  await page.screenshot({
    path: testInfo.outputPath("wishlist-editor-desktop.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Show summary" }).click();
  await expect(collect).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("wishlist-editor-mobile.png"),
    fullPage: true,
    animations: "disabled",
  });

  // Another Profile owns all four, but Ash still needs two.
  await page.getByRole("button", { name: /Switch profile/ }).click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  const profile = page.getByRole("dialog", { name: "Create profile" });
  await profile.getByRole("textbox").fill("Misty");
  await profile
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await page.goto("./#/cards/card/swsh2-154");
  await setOwned(page, 4);
  await page.getByRole("button", { name: /Switch profile/ }).click();
  await page.getByRole("option", { name: "Ash", exact: true }).click();
  await page.goto("./#/decks");
  await expect(tile).toContainText("WISHLIST · 2 missing");
  await tile.click();
  await page.getByRole("button", { name: "Show summary" }).click();
  await collect.getByRole("link", { name: /Boss's Orders/ }).click();
  await setOwned(page, 4);
  await page.goto(deckUrl);
  await expect(row.getByText("Own 4 / 4")).toBeVisible();
  await expect(page.getByText(/WISHLIST ·/)).toHaveCount(0);
  await expect(
    page.getByText("Missing Copies: 0", { exact: true }),
  ).toBeVisible();
  await expect(announcements).toContainText("Missing Copies: 0");
  await page.getByRole("link", { name: "Back to Decks" }).click();
  await expect(tile).not.toContainText("WISHLIST");
  await tile.click();

  // A different app tab writes ownership while the editor remains mounted.
  const other = await context.newPage();
  await mockCatalog(other);
  await other.goto("./#/cards/card/swsh2-154");
  await other.bringToFront();
  await setOwned(other, 2);
  await page.bringToFront();
  await expect(row.getByText("Own 2 / 4")).toBeVisible();
  await expect(page.getByText("WISHLIST · 2 missing")).toBeVisible();
  await expect(announcements).toContainText("Missing Copies: 2");
  await other.bringToFront();
  await setOwned(other, 4);
  await page.bringToFront();
  await expect(row.getByText("Own 4 / 4")).toBeVisible();
  await expect(page.getByText(/WISHLIST ·/)).toHaveCount(0);
  await expect(announcements).toContainText("Missing Copies: 0");
  await other.close();
  expect(errors).toEqual([]);
});
