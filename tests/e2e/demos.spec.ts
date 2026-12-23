import { expect, test, type Page } from "@playwright/test";

/* The interactive reconstructions, exercised through the UI. The detail-page
   instance (#try) is used so the scroll scene never interferes. */

async function openInvoice(page: Page) {
  await page.goto("/work/document-processing#try");
  const demo = page.locator('[data-demo="invoice"]');
  await expect(demo).toBeVisible();
  return demo;
}

test.describe("invoice reconstruction — four paths", () => {
  test("path 1: the clean invoice is ready to approve", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.locator('[data-action="run"]').click();
    const status = demo.getByTestId("invoice-status");
    await expect(status).toContainText("Ready to approve");
    await expect(status).toHaveAttribute("aria-live", "polite");
  });

  test("path 2: a ₱4,950 total goes to review with a ₱450 difference and the field highlighted", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.locator('[data-action="run"]').click();
    const status = demo.getByTestId("invoice-status");
    await expect(status).toContainText("Needs review");
    await expect(status).toContainText("Printed ₱4,950 · expected ₱4,500 · difference ₱450");
    const field = demo.locator('[data-field="printedTotal"]');
    await expect(field).toHaveAttribute("data-state", "warn");
    await expect(field).toContainText("Needs review");
  });

  test("path 3: correcting the value and rerunning clears the review", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.locator('[data-action="run"]').click();
    await demo.getByLabel("Corrected printed total (₱)").fill("4,500");
    await demo.locator('[data-action="apply-correction"]').click();
    await expect(demo.getByTestId("invoice-status")).toContainText("Ready to approve");
    await expect(demo.getByTestId("printed-total")).toHaveText("₱4,500");
  });

  test("path 3b: a wrong correction is caught with the new difference; bad input is explained", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.locator('[data-action="run"]').click();
    const input = demo.getByLabel("Corrected printed total (₱)");
    await input.fill("4.5k");
    await demo.locator('[data-action="apply-correction"]').click();
    await expect(demo.getByText("Enter a whole peso amount, like 4,500.")).toBeVisible();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.fill("4600");
    await demo.locator('[data-action="apply-correction"]').click();
    await expect(demo.getByTestId("invoice-status")).toContainText("difference ₱100");
  });

  test("path 4: a duplicate ID is held even when the totals match", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.getByRole("radio", { name: /INV-0417/ }).check();
    await demo.locator('[data-action="run"]').click();
    const status = demo.getByTestId("invoice-status");
    await expect(status).toContainText("On hold");
    await expect(status).toContainText("Duplicate ID · INV-0417 was already processed on 12 Nov 2026");
    await expect(status).not.toContainText("difference");
    await expect(demo.locator('[data-field="invoiceId"]')).toContainText("Duplicate ID");
    await demo.locator('[data-action="reject"]').click();
    await expect(status).toContainText("Rejected as duplicate");
  });

  test("both faults report both reasons; reset clears everything", async ({ page }) => {
    const demo = await openInvoice(page);
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.getByRole("radio", { name: /INV-0417/ }).check();
    await demo.locator('[data-action="run"]').click();
    const status = demo.getByTestId("invoice-status");
    await expect(status).toContainText("On hold");
    await expect(status.locator("li")).toHaveCount(2);
    await demo.locator('[data-action="reset"]').click();
    await expect(status).toContainText("Not validated yet");
    await expect(demo.getByTestId("printed-total")).toHaveText("₱4,500");
    await expect(demo.getByText("No events yet.")).toBeVisible();
  });

  test("Show the engineering is a disclosure synchronized with the event history", async ({ page }) => {
    const demo = await openInvoice(page);
    const toggle = demo.locator('[data-action="engineering"]');
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const region = page.locator(`#${await toggle.getAttribute("aria-controls")}`);
    await expect(region).toBeHidden();
    await demo.getByRole("radio", { name: "₱4,950" }).check();
    await demo.locator('[data-action="run"]').click();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(region).toBeVisible();
    // The deciding event is preselected: Printed total → Total matches → Review.
    const diagram = demo.getByTestId("engineering-diagram");
    await expect(diagram.locator('[data-node="printedTotal"]')).toHaveAttribute("data-active", "true");
    await expect(diagram.locator('[data-node="total-matches"]')).toHaveAttribute("data-active", "true");
    await expect(diagram.locator('[data-node="review"]')).toContainText("Taken");
    // Keyboard focus does not change the selection; Enter does.
    const idEvent = demo.getByTestId("event-history").getByRole("button", { name: /ID check/ });
    await idEvent.focus();
    await expect(diagram.locator('[data-node="unique-id"]')).not.toHaveAttribute("data-active", "true");
    await page.keyboard.press("Enter");
    await expect(idEvent).toHaveAttribute("aria-pressed", "true");
    await expect(diagram.locator('[data-node="unique-id"]')).toHaveAttribute("data-active", "true");
    await expect(demo.locator('[data-field="invoiceId"]')).toContainText("Selected source");
    await expect(region).toContainText("No OCR or language model runs in this demo");
  });
});

test.describe("search reconstruction", () => {
  test("answers with a highlighted passage, and refuses without evidence", async ({ page }) => {
    await page.goto("/work/enterprise-search#try");
    const demo = page.locator('[data-demo="search"]');
    const status = demo.getByTestId("search-status");
    await expect(status).toHaveAttribute("data-status", "answered");
    await expect(demo.getByTestId("search-passage")).toContainText("within 30 days");
    await expect(demo.getByTestId("search-passage").locator("mark").first()).toBeVisible();

    await demo.locator('label:has(input[data-question="q-budget"])').click();
    await expect(status).toHaveAttribute("data-status", "insufficient");
    await expect(status).toContainText("Not enough evidence");
    await expect(status).toContainText("goes to a person");

    await demo.getByRole("textbox").fill("Who approves access to the finance system?");
    await demo.getByRole("button", { name: "Search" }).click();
    await expect(status).toHaveAttribute("data-status", "answered");
    await expect(status).toContainText("System access");
  });
});

test.describe("inventory reconstruction", () => {
  test("a receipt delivered twice raises stock once", async ({ page }) => {
    await page.goto("/work/inventory-operations#try");
    const demo = page.locator('[data-demo="inventory"]');
    await expect(demo.getByTestId("on-hand")).toContainText("40");
    await demo.locator('[data-action="deliver"]').click();
    await expect(demo.getByTestId("on-hand")).toContainText("64");
    await demo.locator('[data-action="deliver"]').click();
    await expect(demo.getByTestId("on-hand")).toContainText("64");
    await expect(demo.getByTestId("inventory-status")).toContainText("already applied");
    await expect(demo.getByTestId("naive-on-hand")).toHaveText("88");
    await expect(demo.getByTestId("last-event")).toContainText("Ignored duplicate");
    await expect(demo.locator('tr[data-latest="true"]')).toContainText("Ignored duplicate");

    await demo.locator('[data-action="reset"]').click();
    await demo.locator('[data-action="deliver-twice"]').click();
    await expect(demo.getByTestId("on-hand")).toContainText("64");
    await expect(demo.getByTestId("inventory-status")).toContainText("1 applied, 1 ignored");
  });
});
