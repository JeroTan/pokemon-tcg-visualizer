import { expect, test, type Page } from "@playwright/test";

async function noHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
}

test("Profiles persist, validate, filter and switch in a responsive app under the Pages base path", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Who's");
  await noHorizontalScroll(page);
  await page.screenshot({
    path: testInfo.outputPath("create-profile-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("   ");
  await page.getByRole("button", { name: "Create profile" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a profile name");
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.getByRole("textbox").fill("Ash");
  await page.getByRole("button", { name: "Create profile" }).click();
  await expect(
    page.getByRole("heading", { name: "Inventory", exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/pokemon-tcg-visualizer\/#\/inventory$/);
  await page.reload();
  const profileButton = () =>
    page.getByRole("button", { name: /Active Profile:/ });
  await expect(profileButton()).toContainText("Ash");
  await noHorizontalScroll(page);

  await profileButton().click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Create profile" });
  const name = dialog.getByRole("textbox");
  await expect(name).toBeFocused();
  await name.fill("ash");
  await dialog
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("already exists");
  await name.fill("A".repeat(41));
  await dialog
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("40 characters");
  await page.screenshot({
    path: testInfo.outputPath("create-dialog-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  await name.fill("Misty");
  await dialog
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(profileButton()).toContainText("Misty");
  await expect(profileButton()).toBeFocused();
  await profileButton().press("Enter");
  await page.getByRole("option", { name: "Ash", exact: true }).click();
  await expect(profileButton()).toContainText("Ash");
  await profileButton().press("Enter");
  const search = page.getByRole("combobox", { name: "Search profiles" });
  await expect(search).toBeFocused();
  await search.fill("mi");
  await expect(page.getByRole("option", { name: /Ash/ })).toHaveCount(0);
  await expect(
    page.getByRole("option", { name: "Misty", exact: true }),
  ).toBeVisible();
  await noHorizontalScroll(page);
  await page.screenshot({
    path: testInfo.outputPath("profile-search-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(profileButton()).toContainText("Misty");
  await page.reload();
  await expect(profileButton()).toContainText("Misty");

  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(page.getByRole("dialog", { name: "Explore" })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("drawer-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page
    .getByRole("dialog", { name: "Explore" })
    .getByRole("link", { name: "Decks" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeFocused();
  await page.goto("./#/decks");
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeVisible();

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await noHorizontalScroll(page);
    if (width >= 1024)
      await expect(
        page.getByRole("link", { name: "Decks", exact: true }),
      ).toHaveAttribute("aria-current", "page");
    await page.screenshot({
      path: testInfo.outputPath(`shell-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
    await page.goto("./#/styleguide");
    await expect(
      page.getByRole("heading", { name: "Styleguide", exact: true }),
    ).toBeFocused();
    await noHorizontalScroll(page);
    await page.screenshot({
      path: testInfo.outputPath(`styleguide-${width}.png`),
      fullPage: true,
      animations: "disabled",
    });
    await page.goto("./#/decks");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await menu.click();
  await expect(page.getByRole("dialog", { name: "Explore" })).toBeVisible();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(menu).toBeFocused();
  // Explicitly verify skip-link activation does not replace the hash route.
  const skip = page.getByRole("link", { name: "Skip to content" });
  await skip.focus();
  await skip.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeFocused();
  await expect(page).toHaveURL(/#\/decks$/);
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toHaveCSS("outline-width", "3px");
  await page.setViewportSize({ width: 812, height: 375 });
  await noHorizontalScroll(page);
  await profileButton().click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Create profile" }),
  ).toBeVisible();
  await noHorizontalScroll(page);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(profileButton()).toBeFocused();
  expect(errors).toEqual([]);
});
