import { expect, test, type Page } from "@playwright/test";
import bossDetail from "../src/features/catalog/fixtures/boss-detail.json" with { type: "json" };
import charizard from "../src/features/catalog/fixtures/charizard.json" with { type: "json" };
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

async function mockCatalog(page: Page) {
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.route("https://api.tcgdex.net/v2/en/**", async (route) => {
    const url = new URL(route.request().url());
    let data: unknown;
    if (url.pathname.endsWith("/series/tcgp")) data = pocket;
    else if (url.pathname.endsWith("/sets")) data = sets;
    else if (url.pathname.endsWith("/cards")) data = [];
    else if (url.pathname.endsWith("/cards/tcgp")) data = pocketCards;
    else {
      const id = decodeURIComponent(url.pathname.split("/").at(-1)!);
      data =
        id === "base1-4"
          ? { ...charizard, id }
          : { ...bossDetail, id, localId: id.split("-").at(-1) };
    }
    await route.fulfill({ json: data });
  });
}

async function own(page: Page, id: string, qty: number) {
  await page.goto(`./#/cards/card/${id}`);
  const stepper = page.getByRole("spinbutton", { name: "I own" });
  await expect(stepper).toBeEnabled();
  await stepper.fill(String(qty));
  await stepper.press("Enter");
  await expect(
    page.getByRole("status").filter({ hasText: /Saved:|Removed/ }),
  ).toBeVisible();
}

test("own 2 + 1 of two Cards on their Card pages → Inventory shows both with correct totals → filter narrows offline → empty state for a new Profile", async ({
  page,
}) => {
  await mockCatalog(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await start(page);

  // Own 2 copies of one printing and 1 copy of another, on their Card pages.
  await own(page, "base1-4", 2); // Charizard, Base Set
  await own(page, "swsh2-154", 1); // Boss's Orders, Rebel Clash

  // Inventory lists only owned Cards, in colour, with OWNED · N.
  await page.goto("./#/inventory");
  await expect(
    page.getByRole("heading", { level: 1, name: "Inventory", exact: true }),
  ).toBeVisible();
  const grid = page.getByRole("list", { name: "Cards" });
  await expect(grid.getByRole("link", { name: /Charizard/ })).toBeVisible();
  await expect(grid.getByRole("link", { name: /Boss's Orders/ })).toBeVisible();
  await expect(grid.locator(".card-image-not-owned")).toHaveCount(0);
  await expect(page.getByText("OWNED · 2")).toBeVisible();
  await expect(page.getByText("OWNED · 1")).toBeVisible();
  // totals: sum of Owned Quantities + number of printings
  await expect(page.getByText(/^3 Cards · 2 printings$/)).toBeVisible();

  // Tiles open the Card page; breadcrumb starts from Inventory.
  await grid.getByRole("link", { name: /Charizard/ }).click();
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(
    trail.getByRole("link", { name: "Inventory", exact: true }),
  ).toBeVisible();
  await expect(
    trail.getByRole("link", { name: "All Cards", exact: true }),
  ).toHaveCount(0);
  await trail.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Inventory", exact: true }),
  ).toBeVisible();

  const inventoryTile = grid.getByRole("link", { name: /Charizard/ });
  await inventoryTile.click();
  await page.goBack();
  await expect(inventoryTile).toBeFocused();
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 1024 ? 650 : 900 });
    await expect(
      page.getByRole("button", { name: "Filters", exact: true }),
    ).toBeVisible();
    if (width < 1024) {
      await page.getByRole("button", { name: "Filters", exact: true }).click();
      const drawer = page.getByRole("dialog", { name: "Filters", exact: true });
      await expect(
        drawer.getByRole("search", { name: "Filter your Inventory" }),
      ).toBeVisible();
      await drawer.getByRole("button", { name: "Show Cards" }).click();
      await inventoryTile.scrollIntoViewIfNeeded();
      const returnY = await page.evaluate(() => window.scrollY);
      await inventoryTile.click();
      await expect(
        page
          .getByRole("navigation", { name: "Breadcrumb" })
          .getByRole("link", { name: "Inventory", exact: true }),
      ).toBeVisible();
      await page.goBack();
      await expect(inventoryTile).toBeFocused();
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeCloseTo(returnY, -1);
    } else {
      expect(
        (await page.locator(".catalog-compact-bar").boundingBox())!.height,
      ).toBeLessThanOrEqual(72);
    }
  }

  // Filter narrows offline; no TCGdex calls on this screen. Filter state is in the URL.
  await page.route("https://api.tcgdex.net/**", (route) => route.abort());
  await page.route("https://assets.tcgdex.net/**", (route) => route.abort());
  await page.getByRole("searchbox").fill("Charizard");
  await expect(page).toHaveURL(/#\/inventory\?name=Charizard$/);
  await expect(grid.getByRole("link", { name: /Charizard/ })).toBeVisible();
  await expect(grid.getByRole("link", { name: /Boss's Orders/ })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("status").filter({ hasText: /^1 card$/ }),
  ).toBeVisible();
  await page.unroute("https://api.tcgdex.net/**");
  await page.unroute("https://assets.tcgdex.net/**");

  // Empty state for a brand-new Profile.
  await page.getByRole("button", { name: /Switch profile/ }).click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Misty");
  await dialog
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your Inventory is empty" }),
  ).toBeVisible();
  const browse = page.getByRole("link", { name: "Browse All Cards" });
  await expect(browse).toBeVisible();
  await expect(browse).toHaveAttribute("href", "#/cards");
});
