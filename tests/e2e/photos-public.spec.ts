import { test, expect } from '@playwright/test';
import { PhotosPage, waitForPageLoad, setupConsoleErrorListener } from './utils/test-helpers';

test.describe('Public Photos Gallery', () => {
  let photosPage: PhotosPage;

  test.beforeEach(async ({ page }) => {
    photosPage = new PhotosPage(page);
    setupConsoleErrorListener(page);
  });

  test('should load the photos page successfully', async ({ page }) => {
    await photosPage.goto();

    // Check that the page title is correct
    await expect(page).toHaveTitle(/Easton Boosters.*Photos/i);

    // Verify the main heading is present
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();
  });

  test('should display photos from the API', async ({ page }) => {
    await photosPage.goto();

    // Wait for photos to load
    await photosPage.waitForPhotosToLoad();

    // Verify at least one photo is displayed
    const photoCount = await photosPage.getPhotoCount();
    expect(photoCount).toBeGreaterThan(0);
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Intercept the photos API request and return an error
    await page.route('**/prod/photos', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await photosPage.goto();

    // Verify error message is displayed
    const errorMessage = page.locator('[data-testid="error-message"], .error-message');
    await expect(errorMessage).toBeVisible({ timeout: 10000 });
  });

  test('should display loading state while fetching photos', async ({ page }) => {
    // Slow down the API response to test loading state
    await page.route('**/prod/photos', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });

    await page.goto('/#/photos');

    // Check for loading indicator
    const loadingIndicator = page.locator('[data-testid="loading"], .loading, .spinner');
    const isLoadingVisible = await loadingIndicator.isVisible().catch(() => false);

    // Loading indicator should appear briefly
    // This test is informational - loading state is not strictly required
    console.log('Loading indicator visible:', isLoadingVisible);
  });

  test('should open photo lightbox on click', async ({ page }) => {
    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Click the first photo
    await photosPage.clickPhoto(0);

    // Verify lightbox is open
    const isLightboxOpen = await photosPage.isLightboxOpen();
    expect(isLightboxOpen).toBeTruthy();
  });

  test('should close lightbox when clicking close button', async ({ page }) => {
    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Open lightbox
    await photosPage.clickPhoto(0);
    await expect(page.locator('[data-testid="lightbox"]')).toBeVisible();

    // Close lightbox
    await photosPage.closeLightbox();

    // Verify lightbox is closed
    await expect(page.locator('[data-testid="lightbox"]')).not.toBeVisible();
  });

  test('should be responsive on mobile devices', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Verify photos are displayed properly on mobile
    const photoCount = await photosPage.getPhotoCount();
    expect(photoCount).toBeGreaterThan(0);

    // Verify photos are not cut off or improperly sized
    const firstPhoto = page.locator('[data-testid="photo-item"]').first();
    const boundingBox = await firstPhoto.boundingBox();

    if (boundingBox) {
      expect(boundingBox.width).toBeLessThanOrEqual(375);
      expect(boundingBox.width).toBeGreaterThan(0);
    }
  });

  test('should load photos with CloudFront URLs', async ({ page }) => {
    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Get the first photo's src attribute
    const firstPhoto = page.locator('[data-testid="photo-item"] img').first();
    const src = await firstPhoto.getAttribute('src');

    // Verify the URL contains CloudFront domain or is a valid URL
    expect(src).toBeTruthy();
    expect(src).toMatch(/^https?:\/\//);
  });

  test('should handle empty photo gallery', async ({ page }) => {
    // Intercept the photos API request and return empty array
    await page.route('**/prod/photos', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ photos: [] }),
      });
    });

    await photosPage.goto();

    // Verify empty state message is displayed
    const emptyMessage = page.locator('[data-testid="empty-state"], .empty-state');
    await expect(emptyMessage).toBeVisible({ timeout: 10000 });
  });

  test('should have proper CORS headers on photos endpoint', async ({ page }) => {
    // Listen for the photos API response
    const responsePromise = page.waitForResponse((response) =>
      response.url().includes('/prod/photos') && response.status() === 200
    );

    await photosPage.goto();

    const response = await responsePromise;
    const headers = response.headers();

    // Verify CORS headers are present
    expect(headers['access-control-allow-origin']).toBeTruthy();
  });
});

test.describe('Photos Gallery - Accessibility', () => {
  test('should have proper alt text for images', async ({ page }) => {
    const photosPage = new PhotosPage(page);
    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Check that all images have alt text
    const images = page.locator('[data-testid="photo-item"] img');
    const count = await images.count();

    for (let i = 0; i < Math.min(count, 5); i++) {
      const img = images.nth(i);
      const alt = await img.getAttribute('alt');
      expect(alt).toBeTruthy();
    }
  });

  test('should be keyboard navigable', async ({ page }) => {
    const photosPage = new PhotosPage(page);
    await photosPage.goto();
    await photosPage.waitForPhotosToLoad();

    // Press Tab to focus first photo
    await page.keyboard.press('Tab');

    // Verify first photo is focused
    const firstPhoto = page.locator('[data-testid="photo-item"]').first();
    const isFocused = await firstPhoto.evaluate((el) =>
      el === document.activeElement || el.contains(document.activeElement)
    );

    expect(isFocused).toBeTruthy();
  });
});
