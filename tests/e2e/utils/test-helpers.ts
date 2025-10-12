import { Page, expect } from '@playwright/test';

/**
 * Test helper utilities for E2E tests
 */

/**
 * Wait for page to be fully loaded including network idle
 */
export async function waitForPageLoad(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
}

/**
 * Check if an element is visible on the page
 */
export async function isElementVisible(page: Page, selector: string): Promise<boolean> {
  try {
    const element = page.locator(selector);
    return await element.isVisible({ timeout: 5000 });
  } catch {
    return false;
  }
}

/**
 * Scroll to an element and ensure it's in view
 */
export async function scrollToElement(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await element.scrollIntoViewIfNeeded();
}

/**
 * Take a screenshot with a descriptive name
 */
export async function takeScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `test-results/screenshots/${name}.png`, fullPage: true });
}

/**
 * Generate random contact form data
 */
export function generateContactFormData() {
  const timestamp = Date.now();
  return {
    name: `Test User ${timestamp}`,
    email: `test${timestamp}@example.com`,
    subject: `Test Subject ${timestamp}`,
    message: `This is a test message sent at ${new Date().toISOString()}`,
  };
}

/**
 * Wait for API response with specific URL pattern
 */
export async function waitForAPIResponse(
  page: Page,
  urlPattern: string | RegExp,
  timeout: number = 10000
): Promise<import("@playwright/test").APIResponse> {
  const response = await page.waitForResponse(
    (response) => {
      const url = response.url();
      if (typeof urlPattern === 'string') {
        return url.includes(urlPattern);
      }
      return urlPattern.test(url);
    },
    { timeout }
  );
  return response;
}

/**
 * Check for console errors (excluding known acceptable errors)
 */
export function setupConsoleErrorListener(page: Page): void {
  const ignoredErrors = [
    'Failed to load resource',
    'net::ERR_',
  ];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      const shouldIgnore = ignoredErrors.some((ignored) => text.includes(ignored));
      if (!shouldIgnore) {
        console.error('Browser console error:', text);
      }
    }
  });

  page.on('pageerror', (error) => {
    console.error('Page error:', error.message);
  });
}

/**
 * Page Object for Photos Gallery
 */
export class PhotosPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/#/photos');
    await waitForPageLoad(this.page);
  }

  async getPhotoCount(): Promise<number> {
    const photos = this.page.locator('[data-testid="photo-item"]');
    return await photos.count();
  }

  async clickPhoto(index: number = 0) {
    const photos = this.page.locator('[data-testid="photo-item"]');
    await photos.nth(index).click();
  }

  async isLightboxOpen(): Promise<boolean> {
    return await isElementVisible(this.page, '[data-testid="lightbox"]');
  }

  async closeLightbox() {
    const closeButton = this.page.locator('[data-testid="lightbox-close"]');
    await closeButton.click();
  }

  async waitForPhotosToLoad() {
    await this.page.waitForSelector('[data-testid="photo-item"]', { timeout: 10000 });
  }
}

/**
 * Page Object for Contact Form
 */
export class ContactPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/#/contact');
    await waitForPageLoad(this.page);
  }

  async fillForm(data: { name: string; email: string; subject: string; message: string }) {
    await this.page.fill('input[name="name"]', data.name);
    await this.page.fill('input[name="email"]', data.email);
    await this.page.fill('input[name="subject"]', data.subject);
    await this.page.fill('textarea[name="message"]', data.message);
  }

  async submitForm() {
    await this.page.click('button[type="submit"]');
  }

  async isSuccessMessageVisible(): Promise<boolean> {
    return await isElementVisible(this.page, '[data-testid="success-message"]');
  }

  async isErrorMessageVisible(): Promise<boolean> {
    return await isElementVisible(this.page, '[data-testid="error-message"]');
  }

  async getFormValidationErrors(): Promise<string[]> {
    const errors = await this.page.locator('.error-message').allTextContents();
    return errors;
  }
}

/**
 * Page Object for About Page
 */
export class AboutPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto('/#/about');
    await waitForPageLoad(this.page);
  }

  async isBoardMembersSectionVisible(): Promise<boolean> {
    return await isElementVisible(this.page, '[data-testid="board-members"]');
  }

  async getBoardMemberCount(): Promise<number> {
    const members = this.page.locator('[data-testid="board-member"]');
    return await members.count();
  }

  async isContentLoaded(): Promise<boolean> {
    // Check if the main content area has loaded
    const content = await this.page.locator('main').textContent();
    return content !== null && content.length > 100;
  }
}

/**
 * API Test Client for integration testing
 */
export class APITestClient {
  constructor(private baseURL: string) {}

  async getPhotos(): Promise<any> {
    const response = await fetch(`${this.baseURL}/prod/photos`);
    if (!response.ok) {
      throw new Error(`Failed to fetch photos: ${response.status}`);
    }
    return response.json();
  }

  async submitContactForm(data: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<any> {
    const response = await fetch(`${this.baseURL}/prod/contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`Failed to submit contact form: ${response.status}`);
    }
    return response.json();
  }

  async getAboutContent(): Promise<any> {
    const response = await fetch(`${this.baseURL}/prod/about`);
    if (!response.ok) {
      throw new Error(`Failed to fetch about content: ${response.status}`);
    }
    return response.json();
  }
}
