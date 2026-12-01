import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ENERGY_TITLE = "Energy (Basic vs Special)";

async function createProfile(page: Page, path: string) {
  await page.goto(path);
  await page
    .getByRole("textbox", { name: "Profile name (required)" })
    .fill("Ash");
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
}

async function expectNoAxeViolations(page: Page) {
  // Audit the page content under test. The app shell's ProfileSwitcher carries
  // a pre-existing label-content-name-mismatch that is outside this feature.
  const results = await new AxeBuilder({ page }).include("#content").analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}

for (const viewport of [
  { name: "mobile", width: 375, height: 812 },
  { name: "desktop", width: 1440, height: 900 },
] as const) {
  test.describe(`How to at ${viewport.name} (${viewport.width}px)`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("overview → Read more → topic page → breadcrumb back to How to", async ({
      page,
    }) => {
      await createProfile(page, "./#/how-to");
      const overviewHeading = page.getByRole("heading", {
        level: 1,
        name: "How to",
        exact: true,
      });
      await expect(overviewHeading).toBeVisible();
      await expectNoAxeViolations(page);

      const energyTile = page.getByRole("article", { name: ENERGY_TITLE });
      await expect(energyTile).toBeVisible();
      await energyTile
        .getByRole("link", { name: `Read more about ${ENERGY_TITLE}` })
        .click();

      await expect(page).toHaveURL(/#\/how-to\/energy$/);
      const topicHeading = page.getByRole("heading", {
        level: 1,
        name: ENERGY_TITLE,
        exact: true,
      });
      await expect(topicHeading).toBeVisible();
      await expect(topicHeading).toBeFocused();
      await expect(page).toHaveTitle(`${ENERGY_TITLE} · How to`);
      await expectNoAxeViolations(page);

      const breadcrumb = page.getByRole("navigation", {
        name: "Breadcrumb",
      });
      const backToHowTo = breadcrumb.getByRole("link", {
        name: "How to",
        exact: true,
      });
      await expect(backToHowTo).toBeVisible();
      await backToHowTo.click();

      await expect(page).toHaveURL(/#\/how-to$/);
      await expect(overviewHeading).toBeVisible();
    });

    test("direct load of #/how-to/energy opens the Energy topic page", async ({
      page,
    }) => {
      await createProfile(page, "./#/how-to/energy");
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: ENERGY_TITLE,
          exact: true,
        }),
      ).toBeVisible();
      await expect(page).toHaveTitle(`${ENERGY_TITLE} · How to`);
    });
  });
}
