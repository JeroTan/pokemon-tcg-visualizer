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
  expect(
    (await row.getByRole("link").boundingBox())!.height,
  ).toBeGreaterThanOrEqual(44);
  await expect(
    page.getByRole("complementary", { name: "Deck summary" }),
  ).toHaveCSS("overflow-y", "visible");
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
  const refresh = page
    .getByRole("complementary", { name: "Deck summary" })
    .getByRole("link", { name: "Banned list" });
  await refresh.focus();
  await page.keyboard.press("Tab");
  await expect(
    panel.getByRole("button", { name: "Close Add cards" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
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
  await expect(
    page.getByRole("button", { name: "Add cards", exact: true }),
  ).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Add cards" });
  await expect(sheet.getByRole("searchbox")).toBeFocused();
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
  await expect(page.locator("[data-card-id=swsh2-154]")).toContainText(
    "Own 2 / 1",
  );
  await context.setOffline(false);
});

test("pointer drops add exactly one copy, rapid double drops add two, and keyboard + adds the same copy", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setup(page);
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Add cards" });
  await panel.getByRole("searchbox").fill("Boss");
  await expect(panel.getByText("2 Cards", { exact: true })).toBeVisible();
  const row = panel.getByRole("listitem", {
    name: "Boss's Orders, swsh2 154",
    exact: true,
  });
  const target = page.getByRole("region", {
    name: "Cards in this Deck",
    exact: true,
  });
  const handle = row.getByTitle("Drag Boss's Orders to this Deck");
  async function drag(check = false) {
    const source = (await handle.boundingBox())!;
    const drop = (await target.boundingBox())!;
    await page.mouse.move(
      source.x + source.width / 2,
      source.y + source.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(source.x - 12, source.y + source.height / 2);
    await page.mouse.move(drop.x + drop.width / 2, drop.y + 50, { steps: 8 });
    if (check) {
      await expect(target).toHaveAttribute("data-drop-active", "true");
      const status = page.getByRole("status", { name: "Deck check updates" });
      await expect(status).toContainText("Dragging");
      await expect(status).not.toContainText(
        /Added|Deck checks|Missing Copies/,
      );
      expect(
        await page
          .locator("[data-drag-preview]")
          .evaluate((node) => node.getAnimations().length),
      ).toBe(0);
      await page.screenshot({
        path: testInfo.outputPath("drag-hover-reduced-motion.png"),
      });
    }
    await page.mouse.up();
  }
  await drag(true);
  await expect(row).toContainText("In deck: 1");
  await expect(
    page.getByRole("status", { name: "Deck check updates" }),
  ).toContainText("now 1 in deck");
  // No persistence/quantity wait between the two complete pointer gestures.
  await drag(true);
  await drag();
  await expect(row).toContainText("In deck: 3");
  await expect(
    page.getByRole("status", { name: "Deck check updates" }),
  ).toContainText("now 3 in deck");
  const plus = row.getByRole("button", { name: /Increase quantity/ });
  await expect(plus).toBeEnabled();
  await plus.focus();
  await page.keyboard.press("Enter");
  await expect(row).toContainText("In deck: 4");
  await expect(page.getByText("4/60", { exact: false })).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Deck check updates" }),
  ).toContainText("now 4 in deck");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.reload();
  await expect(page.getByText("4/60", { exact: false })).toBeVisible();
});

test("touch gestures on a desktop result handle scroll without starting a drag", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await setup(page);
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Add cards" });
  await panel.getByRole("searchbox").fill("Boss");
  await expect(panel.getByText("2 Cards", { exact: true })).toBeVisible();
  const row = panel.getByRole("listitem", {
    name: "Boss's Orders, swsh2 154",
    exact: true,
  });
  const handle = row.getByTitle("Drag Boss's Orders to this Deck");
  const box = (await handle.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x, y: y - 100 }],
  });
  await expect(page.locator("[data-drag-preview]")).toHaveCount(0);
  await expect(page.locator('[data-drop-active="true"]')).toHaveCount(0);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(row).toContainText("In deck: 0");
  await expect
    .poll(() =>
      row.evaluate((node) => node.parentElement!.parentElement!.scrollTop),
    )
    .toBeGreaterThan(0);
  expect(
    await handle.evaluate((node) => getComputedStyle(node).touchAction),
  ).toBe("auto");
  await row.getByRole("button", { name: /Increase quantity/ }).click();
  await expect(row).toContainText("In deck: 1");
  await cdp.detach();
});

test("TCGdex errors replace loading and filtered retry never requests newest Sets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await setup(page);
  let newestRequests = 0;
  let filteredRequests = 0;
  await page.route("https://api.tcgdex.net/v2/en/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/sets") && url.searchParams.has("sort:field")) {
      newestRequests++;
      return route.fulfill({ status: 503, json: {} });
    }
    if (url.pathname.endsWith("/cards")) {
      if (url.searchParams.get("name") === "Missing") filteredRequests++;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fallback();
  });
  await page.getByRole("button", { name: "Add cards", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "Add cards" });
  await expect(
    panel.getByText("Cards could not be loaded.", { exact: true }),
  ).toBeVisible();
  await expect(panel.getByText("Finding Cards…", { exact: true })).toHaveCount(
    0,
  );
  const initialNewest = newestRequests;
  await panel.getByRole("button", { name: "Try again", exact: true }).click();
  await expect.poll(() => newestRequests).toBeGreaterThan(initialNewest);
  await expect(
    panel.getByText("Cards could not be loaded.", { exact: true }),
  ).toBeVisible();
  await panel.getByRole("searchbox").fill("Missing");
  await expect.poll(() => filteredRequests).toBeGreaterThan(0);
  await expect(
    panel.getByText("Cards could not be loaded.", { exact: true }),
  ).toBeVisible();
  await expect(panel.getByText("Finding Cards…", { exact: true })).toHaveCount(
    0,
  );
  const before = newestRequests;
  const beforeFiltered = filteredRequests;
  await panel.getByRole("button", { name: "Try again", exact: true }).click();
  await expect.poll(() => filteredRequests).toBeGreaterThan(beforeFiltered);
  await expect(
    panel.getByText("Cards could not be loaded.", { exact: true }),
  ).toBeVisible();
  expect(newestRequests).toBe(before);
});
