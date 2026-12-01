import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import boss from "../src/features/catalog/fixtures/boss-detail.json" with { type: "json" };

const cards = [
  { ...boss, image: undefined },
  {
    ...boss,
    image: undefined,
    id: "sv-new-1",
    localId: "1",
    legal: { standard: true, expanded: true },
  },
  { ...boss, image: undefined, id: "old-2", name: "Old Trainer", localId: "2" },
  {
    ...boss,
    image: undefined,
    id: "test-3",
    name: "Pikachu",
    localId: "3",
    category: "Pokemon",
    stage: "Basic",
    types: ["Lightning"],
    legal: { standard: true, expanded: true },
  },
];
async function setup(page: Page) {
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.route("https://api.tcgdex.net/v2/en/**", (route) => {
    const url = new URL(route.request().url());
    const id = url.pathname.split("/cards/")[1];
    const name = url.searchParams.get("name");
    return route.fulfill({
      json: url.pathname.endsWith("series/tcgp")
        ? { sets: [] }
        : url.pathname.endsWith("/sets")
          ? url.search
            ? []
            : [boss.set]
          : id
            ? cards.find((card) => card.id === id)
            : cards.filter(
                (card) =>
                  !name ||
                  (name.startsWith("eq:")
                    ? card.name.includes("Boss") && name.includes("Boss")
                    : card.name.toLowerCase().includes(name.toLowerCase())),
              ),
    });
  });
  await page.goto("./#/decks");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create deck" });
  await dialog.getByRole("textbox").fill("Panel Deck");
  await dialog
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  await page.getByRole("link", { name: /Panel Deck/ }).click();
}

test("builds a Deck entirely in the panel, including five copies and reprint legality; desktop order and axe", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await setup(page);
  const url = page.url();
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Add cards" });
  const search = panel.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("Boss");
  const row = panel.getByRole("listitem", {
    name: "Boss's Orders, swsh2 154",
    exact: true,
  });
  await expect(row).toContainText("NOT OWNED");
  for (let n = 1; n <= 5; n++) {
    await row.getByRole("button", { name: /Increase quantity/ }).click();
    await expect(row).toContainText(`In deck: ${n}`);
  }
  await expect(page.getByText("5/60", { exact: false })).toBeVisible();
  await expect(page.getByRole("region", { name: "Deck checks" })).toContainText(
    "The limit is 4",
  );
  await expect(
    page.getByText("WISHLIST · 5 missing", { exact: true }),
  ).toBeVisible();
  await row.getByRole("button", { name: /Decrease quantity/ }).click();
  await expect(row).toContainText("In deck: 4");
  await panel.getByRole("button", { name: "Legal in Standard" }).click();
  await expect(row).toBeVisible();
  await search.fill("Old Trainer");
  await expect(panel.getByText(/No cards match/)).toBeVisible();
  await search.fill("Pikachu");
  const pikachu = panel.getByRole("listitem", { name: /Pikachu/ });
  await pikachu.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(pikachu).toContainText("In deck: 1");
  await expect(page.getByText("DRAFT · 1", { exact: true })).toBeVisible();
  await expect(page.getByText("5/60", { exact: false })).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Deck check updates" }),
  ).toContainText("Added Pikachu, now 1 in deck");
  await expect(
    page.getByRole("status", { name: "Deck check updates" }),
  ).toHaveCount(1);
  expect(page.url()).toBe(url);
  expect(
    await page.evaluate(() => {
      const cards = document.getElementById("deck-cards")!.closest("section")!;
      const summary = document.querySelector('[aria-label="Deck summary"]')!;
      const panel = document.querySelector('[aria-label="Add cards"]')!;
      return (
        !!(
          cards.compareDocumentPosition(summary) &
          Node.DOCUMENT_POSITION_FOLLOWING
        ) &&
        !!(
          summary.compareDocumentPosition(panel) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
      );
    }),
  ).toBe(true);
  const refresh = page.getByRole("complementary", { name: "Deck summary" }).getByRole("link", { name: "Banned list" });
  await refresh.focus();
  await page.keyboard.press("Tab");
  await expect(
    panel.getByRole("button", { name: "Close Add cards" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  // The Profile switcher label decision is pending with the owner; audit the Deck editor scope.
  expect((await new AxeBuilder({ page }).include("#content").analyze()).violations).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("panel-desktop.png"),
    fullPage: true,
  });
  await panel.getByRole("button", { name: "Close Add cards" }).click();
  await expect(
    page.getByRole("button", { name: "Add cards", exact: true }),
  ).toBeFocused();
  await page.reload();
  await expect(page.getByText("5/60", { exact: false })).toBeVisible();
});

test("375px sheet focuses search, supports keyboard + and offline Inventory snapshots with no overflow or axe violations", async ({
  page,
  context,
}, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setup(page);
  const editorUrl = page.url();
  await page.goto("./#/cards/card/swsh2-154");
  const own = page.getByRole("spinbutton", { name: "I own" });
  await own.fill("2");
  await own.press("Enter");
  await expect(
    page.getByText("Saved: you own 2 copies of Boss's Orders.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(editorUrl);
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Add cards" });
  await expect(sheet.getByRole("searchbox")).toBeFocused();
  await context.setOffline(true);
  await sheet.getByRole("button", { name: "My Inventory only" }).click();
  const row = sheet.getByRole("listitem");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("OWNED · 2");
  await sheet.getByRole("searchbox").fill("Boss");
  await expect(row).toContainText("Boss's Orders");
  const plus = row.getByRole("button", { name: /Increase quantity/ });
  await plus.focus();
  await page.keyboard.press("Enter");
  await expect(row).toContainText("In deck: 1");
  await expect(
    sheet.getByRole("status", { name: "Deck check updates" }),
  ).toContainText("now 1 in deck");
  await expect(
    sheet.getByRole("status", { name: "Deck check updates" }),
  ).toHaveCount(1);
  expect(
    await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("panel-375.png"),
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Add cards", exact: true }),
  ).toBeFocused();
  await expect(page.getByText("1/60", { exact: false })).toBeVisible();
  await context.setOffline(false);
});
