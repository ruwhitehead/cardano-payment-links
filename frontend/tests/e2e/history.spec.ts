import { test, expect } from "@playwright/test";

/**
 * US5: Payment History
 *
 * These tests cover the history page. They mock the API and session so they
 * can run in CI without a live backend or real auth session.
 */

test.describe("History page", () => {
  test("shows empty state when user has no links", async ({ page }) => {
    await page.route("**/api/auth/session", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "user-1", email: "test@example.com" },
          expires: "2099-01-01",
        }),
      });
    });

    await page.route("**/api/v1/creators/me/links**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ links: [], total: 0, page: 1, limit: 20 }),
      });
    });

    await page.goto("/history");
    await expect(page.getByText(/haven't created any payment links/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Create your first/i })).toBeVisible();
  });

  test("shows a list of payment links with correct columns", async ({ page }) => {
    await page.route("**/api/auth/session", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "user-1", email: "test@example.com" },
          expires: "2099-01-01",
        }),
      });
    });

    await page.route("**/api/v1/creators/me/links**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          links: [
            {
              token: "abc123def456",
              receiving_address: "addr_test1...",
              amount_lovelace: "5000000",
              amount_ada: "5.000000",
              memo: "Invoice #1",
              status: "CONFIRMED",
              expires_at: null,
              created_at: "2026-05-22T09:00:00Z",
            },
            {
              token: "xyz789uvw012",
              receiving_address: "addr_test1...",
              amount_lovelace: "2000000",
              amount_ada: "2.000000",
              memo: null,
              status: "UNPAID",
              expires_at: "2026-06-01T00:00:00Z",
              created_at: "2026-05-22T10:00:00Z",
            },
          ],
          total: 2,
          page: 1,
          limit: 20,
        }),
      });
    });

    await page.goto("/history");
    await expect(page.getByRole("heading", { name: "Payment History" })).toBeVisible();
    await expect(page.getByText("5.000000 ADA")).toBeVisible();
    await expect(page.getByText("Invoice #1")).toBeVisible();
    await expect(page.getByText("Confirmed")).toBeVisible();
    await expect(page.getByText("2.000000 ADA")).toBeVisible();
    await expect(page.getByText("Unpaid")).toBeVisible();
  });

  test("shows sign-in prompt when not authenticated", async ({ page }) => {
    await page.route("**/api/auth/session", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({}), // no session
      });
    });

    await page.goto("/history");
    await expect(page.getByText(/sign in/i)).toBeVisible();
  });

  test("pagination controls are visible when there are more than one page", async ({ page }) => {
    await page.route("**/api/auth/session", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: { id: "user-1", email: "test@example.com" },
          expires: "2099-01-01",
        }),
      });
    });

    const links = Array.from({ length: 20 }, (_, i) => ({
      token: `token${String(i).padStart(6, "0")}`,
      receiving_address: "addr_test1...",
      amount_lovelace: "1000000",
      amount_ada: "1.000000",
      memo: null,
      status: "UNPAID",
      expires_at: null,
      created_at: new Date().toISOString(),
    }));

    await page.route("**/api/v1/creators/me/links**", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ links, total: 35, page: 1, limit: 20 }),
      });
    });

    await page.goto("/history");
    await expect(page.getByRole("navigation", { name: "Pagination" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
  });
});
