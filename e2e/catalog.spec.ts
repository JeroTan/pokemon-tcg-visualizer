import { expect, test, type Page } from "@playwright/test";
import bossOrders from "../src/features/catalog/fixtures/boss-orders.json" with { type: "json" };
import bossDetail from "../src/features/catalog/fixtures/boss-detail.json" with { type: "json" };
import charizard from "../src/features/catalog/fixtures/charizard.json" with { type: "json" };
import unown from "../src/features/catalog/fixtures/unown.json" with { type: "json" };
import pocket from "../src/features/catalog/fixtures/pocket-series.json" with { type: "json" };
import pocketCards from "../src/features/catalog/fixtures/pocket-cards.json" with { type: "json" };
import sets from "../src/features/catalog/fixtures/sets.json" with { type: "json" };

async function start(page: Page) {
  await page.goto("./#/cards");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "All Cards", exact: true }),
  ).toBeVisible();
}
async function mockCatalog(page: Page, requests: URL[]) {
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.route("https://api.tcgdex.net/v2/en/**", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    let data: unknown;
    if (url.pathname.endsWith("/series/tcgp")) data = pocket;
    else if (url.pathname.endsWith("/sets")) data = sets;
    else if (url.pathname.endsWith("/cards")) {
      const name = url.searchParams.get("name");
      if (name === "missing") data = [];
      else if (name?.toLowerCase().includes("orders")) data = bossOrders;
      else if (url.searchParams.get("category") === "Energy")
        data = [{ id: "tk-ex-latia-10", localId: "10", name: "Fire Energy" }];
      else {
        const n = Number(url.searchParams.get("pagination:page") ?? 1);
        // Synthetic scale data at the HTTP boundary; fixture Cards test real mapping separately.
        data =
          n <= 25
            ? Array.from({ length: 48 }, (_, i) => ({
                id: `base1-${(n - 1) * 48 + i + 1}`,
                localId: String((n - 1) * 48 + i + 1),
                name: "Charizard",
              }))
            : [];
      }
    } else {
      const id = decodeURIComponent(url.pathname.split("/").at(-1)!);
      data =
        id === unown.id
          ? unown
          : {
              ...(id.startsWith("base1-") ? charizard : bossDetail),
              id,
              localId: id.split("-").at(-1),
              set: id.startsWith("base1-")
                ? charizard.set
                : {
                    ...bossDetail.set,
                    id: id.slice(0, id.lastIndexOf("-")),
                    name: id.slice(0, id.lastIndexOf("-")),
                  },
              name: id.startsWith("base1-") ? "Charizard" : "Boss's Orders",
            };
    }
    await route.fulfill({ json: data });
  });
}

test("server paging stays bounded and All Cards → Card page → Back keeps scroll and filters", async ({
  page,
}, testInfo) => {
  const requests: URL[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockCatalog(page, requests);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await start(page);
  await expect(
    page.getByRole("list", { name: "Cards" }).getByRole("link").first(),
  ).toBeVisible();
  test.setTimeout(60_000);
  // Advance only after each server page is rendered. A tight repeated scroll loop
  // can keep moving virtual rows while data arrives and miss the last sentinel.
  const count = page.locator(".catalog-compact-bar [role=status]");
  for (let serverPage = 1; serverPage <= 26; serverPage++) {
    await expect
      .poll(() =>
        requests.some(
          (url) =>
            url.pathname.endsWith("/cards") &&
            url.searchParams.get("pagination:page") === String(serverPage),
        ),
      )
      .toBe(true);
    await expect
      .poll(async () =>
        Number(
          (await count.textContent())
            ?.match(/[\d,]+/)?.[0]
            .replaceAll(",", "") ?? 0,
        ),
      )
      .toBeGreaterThanOrEqual(Math.min(serverPage * 48, 1200));
    if (serverPage < 26) {
      // Automatic paging may already have started the next request; a disabled
      // button is deliberately a no-op, and a completed Catalog has no button.
      await page
        .getByRole("button", { name: "Load more Cards", exact: true })
        .evaluateAll((buttons) =>
          (buttons[0] as HTMLButtonElement | undefined)?.click(),
        );
    }
  }
  await expect(
    page.getByRole("status").filter({ hasText: /^1,200 cards$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Load more Cards", exact: true }),
  ).toHaveCount(0);
  await expect
    .poll(
      () => requests.filter((url) => url.pathname.endsWith("/cards")).length,
    )
    .toBeGreaterThanOrEqual(21);
  expect(await page.getByRole("listitem").count()).toBeLessThan(100);
  // Choose a fully visible, unobscured tile at a fixed deep offset, rather than
  // the overscan boundary where virtualization can unmount the target.
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, 12_000);
  });
  await page.waitForLoadState("networkidle");
  let deepName: string | null = null;
  await expect
    .poll(async () => {
      deepName = await page
        .getByRole("list", { name: "Cards" })
        .getByRole("link")
        .evaluateAll((links) => {
          const target = links.find((link) => {
            const rect = link.getBoundingClientRect();
            const center = document.elementFromPoint(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
            );
            return (
              rect.top >= 64 &&
              rect.bottom <= window.innerHeight &&
              center !== null &&
              link.contains(center)
            );
          });
          return target?.getAttribute("data-card-id") ?? null;
        });
      return deepName;
    })
    .not.toBeNull();
  const deepCard = page.locator(`[data-card-id="${deepName}"]`);
  await expect(deepCard.getByText("Fire", { exact: true })).toBeVisible();
  await deepCard.scrollIntoViewIfNeeded();
  const deepY = await page.evaluate(() => window.scrollY);
  await deepCard.click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Charizard", exact: true }),
  ).toBeFocused();
  await page.goBack();
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeCloseTo(deepY, -1);
  await expect(page.locator(`[data-card-id="${deepName}"]`)).toBeFocused();
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 12000));
    await page.waitForLoadState("networkidle");
    const bar = page.locator(".catalog-compact-bar");
    expect((await bar.boundingBox())!.height).toBeLessThanOrEqual(72);
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const focused = await page
      .getByRole("list", { name: "Cards" })
      .getByRole("link")
      .evaluateAll((links) => {
        const link = links.find(
          (element) => element.getBoundingClientRect().top < 136,
        ) as HTMLElement | undefined;
        link?.focus();
        return link?.getAttribute("data-card-id");
      });
    expect(focused).toBeTruthy();
    await expect
      .poll(async () => {
        const tile = await page
          .locator(`[data-card-id="${focused}"]`)
          .boundingBox();
        const sticky = await bar.boundingBox();
        return tile!.y - (sticky!.y + sticky!.height);
      })
      .toBeGreaterThanOrEqual(0);
    await page.getByRole("button", { name: "Filters", exact: true }).click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page
    .getByRole("searchbox", { name: "Card Name" })
    .fill("Boss's Orders");
  await expect(page).toHaveURL(/name=Boss/);
  await expect(
    page.getByRole("list", { name: "Cards" }).getByRole("link"),
  ).toHaveCount(3);
  await page.evaluate(() => window.scrollTo(0, 400));
  const y = await page.evaluate(() => window.scrollY);
  const card = page.getByRole("link", {
    name: /^Boss's Orders, me01 114,/,
  });
  await card.click();
  const dialog = page.getByRole("main");
  await expect(
    page.getByRole("heading", { level: 1, name: "Boss's Orders", exact: true }),
  ).toBeFocused();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Standard: Not legal");
  await expect(dialog).toContainText("Expanded: Legal");
  await expect(dialog).toContainText("Data updated 2026-08-20");
  await page.screenshot({
    path: testInfo.outputPath("detail-desktop.png"),
    animations: "disabled",
  });
  await page.goBack();
  await expect(
    page.getByRole("heading", { level: 1, name: "All Cards", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("Boss's Orders");
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeCloseTo(y, -1);
  await expect(card).toBeFocused();
  // Wait for the persister's trailing write, then prove the page works from IndexedDB.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open("pokemon-tcg-catalog-cache");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          const stored = await new Promise<string | undefined>(
            (resolve, reject) => {
              const request = db
                .transaction("queries")
                .objectStore("queries")
                .get("REACT_QUERY_OFFLINE_CACHE");
              request.onsuccess = () => resolve(request.result);
              request.onerror = () => reject(request.error);
            },
          );
          if (!stored) return false;
          return JSON.parse(stored).clientState.queries.some(
            (query: {
              queryKey: unknown[];
              state: { data?: { pages?: { cards: unknown[] }[] } };
            }) =>
              query.queryKey[1] === "search" &&
              JSON.stringify(query.queryKey).includes("Boss's Orders") &&
              query.state.data?.pages?.[0]?.cards.length === 3,
          );
        } finally {
          db.close();
        }
      }),
    )
    .toBe(true);
  await page.route("https://api.tcgdex.net/v2/en/**", (route) => route.abort());
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Cards" }).getByRole("link"),
  ).toHaveCount(3);
  expect(
    requests
      .filter((url) => url.pathname.endsWith("/cards"))
      .every(
        (url) =>
          url.searchParams.has("pagination:page") &&
          ["48", "100"].includes(
            url.searchParams.get("pagination:itemsPerPage") ?? "",
          ),
      ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("all-cards-desktop.png"),
    animations: "disabled",
  });
  expect(errors).toEqual([]);
});

test("All Cards → Card page → breadcrumb back filters by Set and keeps the sidebar active", async ({
  page,
}) => {
  const requests: URL[] = [];
  await mockCatalog(page, requests);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await start(page);
  const navigation = page.getByRole("navigation", { name: "Main" });
  await expect(navigation.getByRole("link")).toHaveText([
    "Inventory",
    "All Cards",
    "Decks",
    "How to",
  ]);
  await navigation
    .getByRole("link", { name: "Inventory", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Inventory", exact: true }),
  ).toBeVisible();
  await expect(
    navigation.getByRole("link", { name: "Inventory", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  // All Cards filters live in the URL; Inventory is a separate owned-Cards screen (issue #14).
  await page.goto("./#/cards?name=Boss%27s+Orders&type=Fire&type=Water");
  await expect(page).toHaveURL(
    /#\/cards\?name=Boss%27s\+Orders&type=Fire&type=Water$/,
  );
  await expect(page.getByRole("searchbox")).toHaveValue("Boss's Orders");
  await page
    .getByRole("list", { name: "Cards" })
    .getByRole("link")
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Boss's Orders", exact: true }),
  ).toBeFocused();
  await expect(
    navigation.getByRole("link", { name: "All Cards", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.locator("[aria-current=page]")).toHaveText(
    "Boss's Orders",
  );
  const set = trail.getByRole("link", { name: "swsh4.5", exact: true });
  await set.focus();
  await set.press("Enter");
  await expect(page).toHaveURL(/#\/cards\?set=swsh4.5$/);
  await expect
    .poll(() =>
      requests.some((url) => url.searchParams.get("set.id") === "eq:swsh4.5"),
    )
    .toBe(true);
  await page
    .getByRole("list", { name: "Cards" })
    .getByRole("link")
    .first()
    .click();
  await trail.getByRole("link", { name: "All Cards", exact: true }).click();
  await expect(page).toHaveURL(/#\/cards$/);
});

test("mobile filters, missing images and encoded detail deep links survive refresh", async ({
  page,
}, testInfo) => {
  const requests: URL[] = [];
  await mockCatalog(page, requests);
  await page.setViewportSize({ width: 375, height: 812 });
  await start(page);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const filters = page.getByRole("dialog", { name: "Filters", exact: true });
  await filters.getByRole("button", { name: "Energy", exact: true }).click();
  await filters.getByRole("button", { name: "Fire", exact: true }).click();
  await page.getByRole("button", { name: "Show Cards" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "1 card" }),
  ).toBeVisible();
  await expect(page.getByRole("list", { name: "Cards" })).toContainText(
    "Image unavailable",
  );
  expect(
    requests.some(
      (url) =>
        url.searchParams.get("category") === "Energy" &&
        url.searchParams.get("types") === "Fire",
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("all-cards-mobile.png"),
    animations: "disabled",
  });
  await page.goto("./#/inventory/card/exu-%253F?category=Pokemon&type=Psychic");
  await expect(
    page.getByRole("heading", { level: 1, name: "Unown", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(
    /#\/cards\/card\/exu-%253F\?category=Pokemon&type=Psychic$/,
  );
  await page.reload();
  const detail = page.getByRole("main");
  await expect(page).toHaveTitle("Unown · exu ? | Poké·TCG Visualizer");
  await expect(
    page.getByRole("heading", { level: 1, name: "Unown", exact: true }),
  ).toBeFocused();
  await expect(detail.locator("dl")).toContainText("Number?");
  await expect(detail).not.toContainText("%3F");
  await expect(detail).toContainText("Image unavailable");
  await expect(detail).toContainText("Psychic");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("detail-mobile.png"),
    animations: "disabled",
  });
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Unseen Forces Unown Collection", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/cards\?set=exu$/);
});

test("Pocket-only pages continue, and an empty search and failed request offer recovery", async ({
  page,
}) => {
  const requests: URL[] = [];
  await mockCatalog(page, requests);
  let fail = true;
  await page.route("https://api.tcgdex.net/v2/en/cards?**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("name") === "missing") {
      await route.fulfill({ json: [] });
      return;
    }
    if (fail) {
      await route.fulfill({ status: 503, json: {} });
      return;
    }
    const n = url.searchParams.get("pagination:page");
    await route.fulfill({
      json:
        n === "1"
          ? Array.from({ length: 48 }, (_, i) => ({ ...pocketCards[i % 2] }))
          : bossOrders,
    });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await start(page);
  await expect(page.getByRole("alert")).toContainText("could not be loaded");
  fail = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("list", { name: "Cards" }).getByRole("link"),
  ).toHaveCount(3);
  await expect(page.getByText("Bulbasaur", { exact: true })).toHaveCount(0);
  await page.getByRole("searchbox").fill("missing");
  await expect(
    page.getByRole("heading", { name: "No cards match" }),
  ).toBeVisible();
});

test("All Cards adds two Boss's Orders printings, zero removes one, and reload keeps the Deck summary", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockCatalog(page, []);
  await start(page);
  await page
    .getByRole("searchbox", { name: "Card Name" })
    .fill("Boss's Orders");
  const tiles = page.getByRole("list", { name: "Cards" }).getByRole("listitem");
  await expect(tiles).toHaveCount(3);
  await expect(
    tiles.first().getByRole("button", { name: /Add Boss.*to deck/ }),
  ).toHaveCount(0);
  // With no Decks, opening a Card provides the Create deck action.
  await tiles.first().getByRole("link").click();
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const initialCreate = page.getByRole("dialog", {
    name: "Create deck",
    exact: true,
  });
  await initialCreate
    .getByRole("textbox", { name: "Deck name (required)" })
    .fill("Lugia Box");
  await initialCreate
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  await expect(initialCreate).not.toBeVisible();
  await page.goBack();
  // The tile's Add button reaches the independent panel inside the current detail.
  const tileAdd = tiles
    .first()
    .getByRole("button", { name: /Add Boss.*to deck/ });
  await tileAdd.focus();
  await tileAdd.press("Enter");
  const detail = page.getByRole("main");
  const qty = detail.getByRole("spinbutton", { name: /Quantity/ });
  await qty.fill("4");
  await qty.press("Tab");
  await detail
    .getByRole("button", { name: "Add to deck", exact: true })
    .press("Enter");
  await expect(
    detail.getByRole("status").filter({ hasText: "Added" }),
  ).toContainText("Added 4 × Boss's Orders to Lugia Box.");
  await page.screenshot({
    path: testInfo.outputPath("add-to-deck-desktop.png"),
    animations: "disabled",
  });
  await page.goBack();
  await expect(tileAdd).toBeFocused();
  await tiles.nth(1).getByRole("link").click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Boss's Orders", exact: true }),
  ).toBeVisible();
  await detail
    .getByRole("button", { name: "Add to deck", exact: true })
    .click();
  await expect(
    detail.getByRole("status").filter({ hasText: "Added" }),
  ).toContainText("Added 1 × Boss's Orders to Lugia Box.");
  await page.goBack();
  await page.getByRole("link", { name: "Decks", exact: true }).click();
  await page.getByRole("link", { name: /Lugia Box/ }).click();
  await expect(page.getByText("5/60", { exact: false })).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveCount(2);
  const summary = page.getByRole("complementary", { name: "Deck summary" });
  await expect(summary.locator("dl")).toContainText("Trainer5");
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`deck-editor-${width}.png`),
      animations: "disabled",
    });
  }
  const first = page.getByRole("spinbutton", {
    name: "Quantity for Boss's Orders, swsh4.5 58",
  });
  await first.fill("0");
  await first.press("Enter");
  await expect(page.getByRole("spinbutton")).toHaveCount(1);
  await expect(
    page.getByRole("status").filter({ hasText: "Removed" }),
  ).toContainText("Removed Boss's Orders, swsh4.5 58 from this Deck.");
  await expect(
    page.getByRole("heading", { name: "Cards in this Deck" }),
  ).toBeFocused();
  await page.reload();
  await expect(page.getByText("1/60", { exact: false })).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveValue("1");
  await expect(summary.locator("dl")).toContainText("Trainer1");
});

test("ownership greys only art, view mode resets, and I own 2 persists and stays isolated per Profile", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockCatalog(page, []);
  // Keep image elements available so computed ownership treatment is observable.
  await page.route("https://assets.tcgdex.net/**", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="630" height="880"><rect width="630" height="880" fill="blue"/></svg>',
    }),
  );
  await start(page);
  await page
    .getByRole("searchbox", { name: "Card Name" })
    .fill("Boss's Orders");
  const tile = page.getByRole("link", {
    name: /^Boss's Orders, me01 114,/,
  });
  await expect(tile.getByText("NOT OWNED", { exact: true })).toBeVisible();
  await expect(tile.getByRole("img")).toHaveCSS("filter", "grayscale(1)");
  await expect(tile.getByRole("img")).toHaveCSS("opacity", "0.6");
  await expect(tile).toHaveCSS("filter", "none");
  await tile.click();
  const main = page.getByRole("main");
  const image = main.getByRole("img");
  const toggle = main.getByRole("button", { name: "Show in colour" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(image).toHaveCSS("filter", "grayscale(1)");
  await toggle.focus();
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(image).toHaveCSS("filter", "none");
  await expect(main.getByRole("spinbutton", { name: "I own" })).toHaveValue(
    "0",
  );
  await page.goBack();
  await expect(tile.getByText("NOT OWNED", { exact: true })).toBeVisible();
  await tile.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  const quantity = main.getByRole("spinbutton", { name: "I own" });
  await quantity.fill("2");
  await quantity.press("Enter");
  await expect(
    main.getByRole("status").filter({ hasText: "Saved:" }),
  ).toContainText("Saved: you own 2 copies of Boss's Orders.");
  await expect(toggle).toHaveCount(0);
  await expect(image).toHaveCSS("filter", "none");
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`ownership-detail-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.goBack();
  await expect(tile.getByText("OWNED · 2", { exact: true })).toBeVisible();
  await expect(tile.getByRole("img")).toHaveCSS("filter", "none");
  await expect(tile.getByRole("img")).toHaveCSS("opacity", "1");
  await page.reload();
  await expect(tile.getByText("OWNED · 2", { exact: true })).toBeVisible();
  await expect(tile.getByRole("img")).toHaveCSS("filter", "none");
  const switcher = page.getByRole("button", { name: /Active Profile:/ });
  await switcher.click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  const create = page.getByRole("dialog", { name: "Create profile" });
  await create.getByRole("textbox").fill("Misty");
  await create
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(switcher).toContainText("Misty");
  await expect(tile.getByText("NOT OWNED", { exact: true })).toBeVisible();
  await expect(tile.getByRole("img")).toHaveCSS("filter", "grayscale(1)");
  await tile.click();
  await expect(quantity).toHaveValue("0");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await switcher.click();
  await page.getByRole("option", { name: "Ash", exact: true }).click();
  await expect(quantity).toHaveValue("2");
  await expect(toggle).toHaveCount(0);
  await quantity.fill("0");
  await quantity.press("Enter");
  await expect(
    main.getByRole("status").filter({ hasText: "Removed" }),
  ).toContainText("Removed Boss's Orders from your Inventory.");
  await page.goBack();
  await expect(tile.getByText("NOT OWNED", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("default browsing pages the newest released physical Set first and filters retain normal server search", async ({
  page,
}) => {
  const requests: URL[] = [];
  await mockCatalog(page, requests);
  await page.route("https://api.tcgdex.net/v2/en/sets**", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    if (url.pathname.endsWith("/sets")) {
      await route.fulfill({
        json: [
          { id: "future", name: "Future" },
          { id: "A1", name: "Pocket" },
          { id: "imageless", name: "Newer without images" },
          { id: "swsh2", name: "Rebel Clash" },
          { id: "base1", name: "Base Set" },
        ],
      });
    } else
      await route.fulfill({
        json: {
          releaseDate: url.pathname.endsWith("future")
            ? "2999-01-01"
            : "2020-05-01",
          cardCount: { total: 2 },
          cards: url.pathname.endsWith("imageless")
            ? [{ id: "imageless-1" }, { id: "imageless-2" }]
            : [
                { image: "https://assets.tcgdex.net/en/swsh/swsh2/1" },
                { image: "https://assets.tcgdex.net/en/swsh/swsh2/2" },
              ],
        },
      });
  });
  await page.route("https://api.tcgdex.net/v2/en/cards?**", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const data =
      url.searchParams.get("set.id") === "eq:swsh2"
        ? [
            { id: "swsh2-1", name: "New first", localId: "1" },
            { id: "swsh2-2", name: "New second", localId: "2" },
          ]
        : [{ id: "base1-4", name: "Charizard", localId: "4" }];
    await route.fulfill({ json: data });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await start(page);
  const links = page.getByRole("list", { name: "Cards" }).getByRole("link");
  await expect(links).toHaveCount(3);
  expect(
    await links.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("data-card-id")),
    ),
  ).toEqual(["swsh2-1", "swsh2-2", "base1-4"]);
  expect(
    requests.some(
      (url) =>
        url.searchParams.get("sort:field") === "releaseDate" &&
        url.searchParams.get("sort:order") === "DESC",
    ),
  ).toBe(true);
  expect(requests.some((url) => url.pathname.endsWith("/sets/A1"))).toBe(false);
  expect(
    requests.some(
      (url) =>
        url.searchParams.get("set.id") === "neq:swsh2" &&
        url.searchParams.get("pagination:page") === "1",
    ),
  ).toBe(true);
  await page.getByRole("searchbox").fill("Charizard");
  await expect(page).toHaveURL(/name=Charizard/);
  await expect(links).toHaveCount(1);
  const filtered = requests.find(
    (url) => url.searchParams.get("name") === "Charizard",
  )!;
  expect(filtered.searchParams.has("set.id")).toBe(false);
  expect(filtered.searchParams.get("pagination:page")).toBe("1");
});

test("offline errors use plain copy, correct headings and recovery navigation without a zero count", async ({
  page,
}) => {
  await mockCatalog(page, []);
  await page.route("https://api.tcgdex.net/v2/en/**", (route) => route.abort());
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await expect(
    page.getByRole("heading", {
      name: "Sets could not be loaded",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Cards unavailable" }),
  ).toBeVisible();
  await expect(page.getByText("Failed to fetch", { exact: false })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("status").filter({ hasText: /^0 cards$/ }),
  ).toHaveCount(0);
  await page.goto("./#/cards/card/missing-999?from=inventory");
  await expect(
    page.getByRole("heading", { name: "Card unavailable", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Inventory", exact: true }),
  ).toHaveAttribute("href", "#/inventory");
});
