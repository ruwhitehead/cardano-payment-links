import { test, expect } from "@playwright/test";

/**
 * US2: Pay via a Payment Link
 *
 * These tests cover the full payer journey. Wallet-interaction tests are marked
 * skip because they require a real CIP-30 extension (Nami/Eternl/Lace) installed
 * in the test browser. Run manually against the Preprod testnet to validate.
 *
 * The static rendering tests (no wallet) run in CI without a wallet extension.
 */

test.describe("Payment page — static rendering", () => {
  test("shows payment details for a valid token", async ({ page }) => {
    // Intercept the API call so we don't need a running backend
    await page.route("**/api/v1/links/*", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          token: "testtoken123",
          receiving_address: "addr_test1qz2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer3jcu5d8ps7zex2k2xt3uqxgjqnnj83ws8lhrn648jjxtwq2ytjqp",
          amount_lovelace: "5000000",
          amount_ada: "5.000000",
          memo: "Invoice #42",
          status: "UNPAID",
          expires_at: null,
          tx_hash: null,
          confirmed_at: null,
        }),
      });
    });

    await page.goto("/pay/testtoken123");
    await expect(page.getByRole("heading", { name: "Complete Payment" })).toBeVisible();
    await expect(page.getByText("5.000000 ADA")).toBeVisible();
    await expect(page.getByText("Invoice #42")).toBeVisible();
  });

  test("shows expired message for an expired link", async ({ page }) => {
    await page.route("**/api/v1/links/*", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          token: "expiredtoken1",
          receiving_address: "addr_test1...",
          amount_lovelace: "2000000",
          amount_ada: "2.000000",
          memo: null,
          status: "EXPIRED",
          expires_at: "2026-01-01T00:00:00Z",
          tx_hash: null,
          confirmed_at: null,
        }),
      });
    });

    await page.goto("/pay/expiredtoken1");
    await expect(page.getByRole("heading", { name: "Payment Link Expired" })).toBeVisible();
  });

  test("shows confirmed message for an already-confirmed link", async ({ page }) => {
    await page.route("**/api/v1/links/*", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          token: "confirmedtoken",
          receiving_address: "addr_test1...",
          amount_lovelace: "3000000",
          amount_ada: "3.000000",
          memo: null,
          status: "CONFIRMED",
          expires_at: null,
          tx_hash: "a".repeat(64),
          confirmed_at: "2026-05-22T10:00:00Z",
        }),
      });
    });

    await page.goto("/pay/confirmedtoken");
    await expect(page.getByRole("heading", { name: "Payment Confirmed" })).toBeVisible();
  });

  test("shows error message when link is not found", async ({ page }) => {
    await page.route("**/api/v1/links/*", (route) => {
      route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ message: "Not found" }) });
    });

    await page.goto("/pay/doesnotexist");
    await expect(page.getByRole("alert")).toContainText("not found");
  });

  test("shows wallet prompt when no wallet is detected", async ({ page }) => {
    await page.route("**/api/v1/links/*", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          token: "testtoken123",
          receiving_address: "addr_test1...",
          amount_lovelace: "2000000",
          amount_ada: "2.000000",
          memo: null,
          status: "UNPAID",
          expires_at: null,
          tx_hash: null,
          confirmed_at: null,
        }),
      });
    });

    await page.goto("/pay/testtoken123");
    // No cardano object in browser — should show install prompt
    await expect(page.getByText(/No compatible wallet detected/i)).toBeVisible();
  });
});

test.describe("Payment page — wallet interaction (requires testnet wallet extension)", () => {
  test.skip("payer can connect Nami wallet and submit payment", async ({ page }) => {
    // Manual test: requires Nami extension installed with testnet ADA
    await page.goto("/pay/REPLACE_WITH_REAL_TOKEN");
    await page.getByRole("button", { name: /Pay with Nami/i }).click();
    // Wallet popup appears — approve in extension
    await expect(page.getByRole("heading", { name: "Payment Pending" })).toBeVisible({ timeout: 30000 });
  });

  test.skip("status transitions from PENDING to CONFIRMED after block inclusion", async ({ page }) => {
    // Manual test: submit payment then wait for Blockfrost to confirm
    await page.goto("/pay/REPLACE_WITH_REAL_TOKEN");
    // After submitting, poll until CONFIRMED appears (up to 5 min on Preprod)
    await expect(page.getByRole("heading", { name: "Payment Confirmed" })).toBeVisible({ timeout: 300000 });
  });
});
