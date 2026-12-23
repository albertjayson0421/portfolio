import { expect, test } from "@playwright/test";

const BOOKING = "https://calendar.app.google/xxRcKQMLkMdGdUnH9";

test.describe("booking link", () => {
  for (const path of ["/", "/lab", "/work", "/work/document-processing", "/work/saas-platform", "/resume"]) {
    test(`every "Book a meeting" link on ${path} has the exact href`, async ({ page }) => {
      await page.goto(path);
      const links = page.locator("a[data-booking-link]");
      const count = await links.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        await expect(links.nth(i)).toHaveAttribute("href", BOOKING);
        await expect(links.nth(i)).toHaveAttribute("target", "_blank");
        await expect(links.nth(i)).toHaveAttribute("rel", /noopener/);
        await expect(links.nth(i)).toContainText("Book a meeting");
      }
    });
  }

  test("a booking link is visible in the first viewport", async ({ page }) => {
    await page.goto("/");
    const visible = page.locator("a[data-booking-link]:visible").first();
    await expect(visible).toBeInViewport();
    await expect(visible).toHaveAccessibleName(/Book a meeting.*Google Calendar/);
  });

  test("the case study ends with the booking link", async ({ page }) => {
    await page.goto("/work/inventory-operations");
    const end = page.locator('nav[aria-label="Next steps"] a[data-booking-link]');
    await expect(end).toHaveAttribute("href", BOOKING);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("content and the booking link work with no JS", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Albert");
    await expect(page.getByText("Staff Full Stack & AI Automation Engineer").first()).toBeVisible();
    await expect(page.locator("a[data-booking-link]").first()).toHaveAttribute("href", BOOKING);
    // The Lab's demo sheet is server-rendered and visible (nothing waits for hydration).
    await page.goto("/lab");
    await expect(page.getByTestId("printed-total").first()).toHaveText("₱4,500");
    await expect(page.locator("[data-scene-paper]")).toBeVisible();
  });
});
