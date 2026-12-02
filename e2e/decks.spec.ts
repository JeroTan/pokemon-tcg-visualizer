import { expect, test } from "@playwright/test";

test("Decks persist, rename, change Format, delete with Undo and stay scoped to the Active Profile", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page.getByRole("button", { name: "Create profile" }).click();
  await page.goto("./#/decks");
  await expect(
    page.getByRole("heading", { name: "No decks yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const create = page.getByRole("dialog", { name: "Create deck" });
  await expect(create.getByRole("textbox")).toBeFocused();
  await create.getByRole("textbox").fill("Lugia Box");
  await create
    .getByRole("button", { name: "Create deck", exact: true })
    .click();
  const tile = () => page.getByRole("link", { name: /Lugia/ });
  await expect(tile()).toContainText("standard");
  await page.screenshot({
    path: testInfo.outputPath("deck-tiles-1280.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Actions for Lugia Box" }).click();
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  const rename = page.getByRole("dialog", { name: "Rename deck" });
  await rename.getByRole("textbox").fill("Lugia Expanded");
  await rename.getByRole("button", { name: "Save name" }).click();
  await expect(
    page.getByRole("button", { name: "Actions for Lugia Expanded" }),
  ).toBeFocused();
  await tile().click();
  const deckUrl = page.url();
  await expect(
    page.getByRole("heading", { name: "Lugia Expanded", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("0/60", { exact: false })).toBeVisible();
  await page.getByRole("combobox", { name: /^Format/ }).selectOption("expanded");
  await expect(
    page.getByRole("status").filter({ hasText: "Format saved: Expanded." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Lugia Expanded", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Format/ })).toHaveValue(
    "expanded",
  );
  await expect(page).toHaveTitle(
    "Lugia Expanded · Decks | Poké·TCG Visualizer",
  );
  expect(
    await page.evaluate(() => {
      const cards = document.getElementById("deck-cards")!.closest("section")!;
      const summary = document.querySelector('[aria-label="Deck summary"]')!;
      return Boolean(
        cards.compareDocumentPosition(summary) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }),
  ).toBe(true);
  await page.goto("./#/how-to/energy");
  await expect(page).toHaveTitle("How to | Poké·TCG Visualizer");
  await page.goto(deckUrl);
  await expect(page).toHaveTitle(
    "Lugia Expanded · Decks | Poké·TCG Visualizer",
  );
  await page.screenshot({
    path: testInfo.outputPath("deck-editor-1280.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Show summary" }).click();
  await expect(page.getByRole("combobox", { name: /^Format/ })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("deck-editor-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const profile = page.getByRole("button", { name: /Switch profile/ });
  await profile.click();
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  const createProfile = page.getByRole("dialog", { name: "Create profile" });
  await createProfile.getByRole("textbox").fill("Misty");
  await createProfile
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Deck not found", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Deck not found", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to Decks" }).click();
  await expect(
    page.getByRole("heading", { name: "No decks yet" }),
  ).toBeVisible();
  await profile.click();
  await page.getByRole("option", { name: "Ash", exact: true }).click();
  await expect(tile()).toContainText("expanded");
  await page
    .getByRole("button", { name: "Actions for Lugia Expanded" })
    .click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  let confirm = page.getByRole("dialog", {
    name: "Delete deck 'Lugia Expanded'?",
  });
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Actions for Lugia Expanded" }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Actions for Lugia Expanded" })
    .click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  confirm = page.getByRole("dialog", { name: "Delete deck 'Lugia Expanded'?" });
  await page.screenshot({
    path: testInfo.outputPath("delete-deck-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  await confirm.getByRole("button", { name: "Delete deck" }).click();
  await expect(
    page.getByRole("heading", { name: "No decks yet" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeFocused();
  await page.screenshot({
    path: testInfo.outputPath("undo-deck-375.png"),
    fullPage: true,
    animations: "disabled",
  });
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  await undo.focus();
  // The four-second timeout pauses while a keyboard user is using the toast.
  await page.waitForTimeout(4100);
  await expect(undo).toBeFocused();
  await undo.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Decks", exact: true }),
  ).toBeFocused();
  await expect(tile()).toBeVisible();
  await page.reload();
  await expect(tile()).toContainText("expanded");
  await page.goto(deckUrl.replace(/[^/]+$/, "missing-deck"));
  await expect(
    page.getByRole("heading", { name: "Deck not found", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("Create a deck as Expanded from the Create deck dialog", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page.getByRole("button", { name: "Create profile" }).click();
  // Wait for the profile to be saved and the shell to render before navigating.
  await expect(
    page.getByRole("button", { name: /^Ash\s*Switch profile$/ }),
  ).toBeVisible();
  await page.goto("./#/decks");
  await expect(
    page.getByRole("heading", { name: "No decks yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create deck", exact: true }).click();
  const create = page.getByRole("dialog", { name: "Create deck" });
  await create.getByRole("textbox").fill("Expanded Box");
  // Native control inside the modal: visible and operable, not trapped behind the scrim.
  const format = create.getByRole("combobox", { name: "Format" });
  await expect(format).toBeVisible();
  await format.selectOption("expanded");
  await expect(format).toHaveValue("expanded");
  await create.getByRole("button", { name: "Create deck", exact: true }).click();
  const tile = page.getByRole("link", { name: /Expanded Box/ });
  await expect(tile).toBeVisible();
  await expect(tile).toContainText("expanded");
  expect(errors).toEqual([]);
});
