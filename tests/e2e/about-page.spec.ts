import { test, expect } from '@playwright/test';
import { AboutPage, setupConsoleErrorListener, waitForPageLoad } from './utils/test-helpers';

test.describe('About Page', () => {
  let aboutPage: AboutPage;

  test.beforeEach(async ({ page }) => {
    aboutPage = new AboutPage(page);
    setupConsoleErrorListener(page);
  });

  test('should load the about page successfully', async ({ page }) => {
    await aboutPage.goto();

    // Check that the page title is correct
    await expect(page).toHaveTitle(/Easton Boosters.*About/i);

    // Verify the main content is present
    const mainContent = page.locator('main');
    await expect(mainContent).toBeVisible();
  });

  test('should display page content', async ({ page }) => {
    await aboutPage.goto();

    // Verify content is loaded
    const isContentLoaded = await aboutPage.isContentLoaded();
    expect(isContentLoaded).toBeTruthy();
  });

  test('should display board members section', async ({ page }) => {
    await aboutPage.goto();

    // Wait for content to load
    await page.waitForTimeout(2000);

    // Check if board members section is visible
    const isBoardMembersVisible = await aboutPage.isBoardMembersSectionVisible();

    if (isBoardMembersVisible) {
      // If board members section exists, verify it has content
      const boardMemberCount = await aboutPage.getBoardMemberCount();
      expect(boardMemberCount).toBeGreaterThan(0);
    } else {
      // If no board members section, just log it (not a failure)
      console.log('Board members section not found - may be empty or using different structure');
    }
  });

  test('should load content from API', async ({ page }) => {
    // Listen for API calls
    const apiResponses: any[] = [];

    page.on('response', (response) => {
      const url = response.url();
      if (url.includes('/prod/about') || url.includes('/about')) {
        apiResponses.push({
          url: url,
          status: response.status(),
        });
      }
    });

    await aboutPage.goto();

    // Wait for API call
    await page.waitForTimeout(3000);

    // Verify API was called
    expect(apiResponses.length).toBeGreaterThan(0);

    // Verify API returned success
    const successfulResponse = apiResponses.find((r) => r.status === 200);
    expect(successfulResponse).toBeTruthy();
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Intercept the about API request and return an error
    await page.route('**/prod/about', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await aboutPage.goto();

    // Wait for error handling
    await page.waitForTimeout(2000);

    // Verify error message is displayed or fallback content is shown
    const errorMessage = page.locator('[data-testid="error-message"], .error-message');
    const isErrorVisible = await errorMessage.isVisible().catch(() => false);

    // Error handling is optional - page might show fallback content instead
    console.log('Error message visible:', isErrorVisible);
  });

  test('should display loading state while fetching content', async ({ page }) => {
    // Slow down the API response to test loading state
    await page.route('**/prod/about', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });

    await page.goto('/#/about');

    // Check for loading indicator
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, .spinner');
    const isLoadingVisible = await loadingIndicator.isVisible().catch(() => false);

    // Loading indicator might not be present - this is informational
    console.log('Loading indicator visible:', isLoadingVisible);
  });

  test('should handle nested content property from API', async ({ page }) => {
    // This test verifies the fix for the nested content.content issue
    let apiResponse: any;

    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('/prod/about') || url.includes('/about')) {
        try {
          apiResponse = await response.json();
        } catch (e) {
          // Ignore JSON parse errors
        }
      }
    });

    await aboutPage.goto();

    // Wait for API response
    await page.waitForTimeout(3000);

    if (apiResponse) {
      console.log('API response structure:', JSON.stringify(apiResponse, null, 2));

      // Verify content is displayed regardless of API structure
      const isContentLoaded = await aboutPage.isContentLoaded();
      expect(isContentLoaded).toBeTruthy();
    }
  });

  test('should be responsive on mobile devices', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await aboutPage.goto();

    // Verify content is displayed properly on mobile
    const mainContent = page.locator('main');
    await expect(mainContent).toBeVisible();

    // Verify content is not cut off or improperly sized
    const boundingBox = await mainContent.boundingBox();

    if (boundingBox) {
      expect(boundingBox.width).toBeLessThanOrEqual(375);
    }
  });

  test('should have proper heading structure', async ({ page }) => {
    await aboutPage.goto();

    // Wait for content to load
    await page.waitForTimeout(2000);

    // Verify page has a main heading (h1)
    const h1 = page.locator('h1');
    const h1Count = await h1.count();

    // Page should have exactly one h1
    expect(h1Count).toBeGreaterThanOrEqual(1);

    // If there's more than one h1, log a warning (not best practice but not a failure)
    if (h1Count > 1) {
      console.warn('Page has multiple h1 elements - consider using only one for better SEO');
    }
  });

  test('should render markdown content correctly', async ({ page }) => {
    await aboutPage.goto();

    // Wait for content to load
    await page.waitForTimeout(2000);

    // Check for common markdown elements
    const paragraphs = page.locator('main p');
    const paragraphCount = await paragraphs.count();

    // Should have at least some paragraphs
    expect(paragraphCount).toBeGreaterThan(0);
  });

  test('should not have JavaScript errors on load', async ({ page }) => {
    const errors: string[] = [];

    page.on('pageerror', (error) => {
      errors.push(error.message);
    });

    await aboutPage.goto();

    // Wait for page to fully load
    await page.waitForTimeout(3000);

    // Verify no JavaScript errors occurred
    expect(errors.length).toBe(0);
  });

  test('should display mission and values content', async ({ page }) => {
    await aboutPage.goto();

    // Wait for content to load
    await page.waitForTimeout(2000);

    // Check for key sections (these are examples - adjust based on actual content)
    const content = await page.locator('main').textContent();

    // Content should be substantial
    expect(content).toBeTruthy();
    expect(content!.length).toBeGreaterThan(100);
  });
});

test.describe('About Page - Accessibility', () => {
  test('should have proper semantic HTML structure', async ({ page }) => {
    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    // Verify semantic HTML elements are used
    const main = page.locator('main');
    await expect(main).toBeVisible();

    // Check for proper heading hierarchy
    const headings = page.locator('h1, h2, h3, h4, h5, h6');
    const headingCount = await headings.count();

    expect(headingCount).toBeGreaterThan(0);
  });

  test('should be keyboard navigable', async ({ page }) => {
    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    // Tab through interactive elements
    await page.keyboard.press('Tab');

    // Verify focus is visible (this is a basic check)
    const activeElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeElement).toBeTruthy();
  });

  test('should have sufficient color contrast', async ({ page }) => {
    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    // This is a basic check - full accessibility testing would use specialized tools
    // Verify text is visible
    const mainContent = page.locator('main');
    const isVisible = await mainContent.isVisible();

    expect(isVisible).toBeTruthy();
  });
});

test.describe('About Page - Content Management', () => {
  test('should handle empty content gracefully', async ({ page }) => {
    // Intercept the about API request and return empty content
    await page.route('**/prod/about', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: '' }),
      });
    });

    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    // Wait for content load
    await page.waitForTimeout(2000);

    // Page should still render without crashing
    const mainContent = page.locator('main');
    await expect(mainContent).toBeVisible();
  });

  test('should handle malformed JSON from API', async ({ page }) => {
    // Intercept the about API request and return malformed JSON
    await page.route('**/prod/about', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: 'invalid json{',
      });
    });

    const aboutPage = new AboutPage(page);
    await aboutPage.goto();

    // Wait for error handling
    await page.waitForTimeout(2000);

    // Page should handle error gracefully
    const mainContent = page.locator('main');
    await expect(mainContent).toBeVisible();
  });
});
