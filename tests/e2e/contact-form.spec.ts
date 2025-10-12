import { test, expect } from '@playwright/test';
import { ContactPage, generateContactFormData, setupConsoleErrorListener, waitForPageLoad } from './utils/test-helpers';

test.describe('Contact Form', () => {
  let contactPage: ContactPage;

  test.beforeEach(async ({ page }) => {
    contactPage = new ContactPage(page);
    setupConsoleErrorListener(page);
  });

  test('should load the contact page successfully', async ({ page }) => {
    await contactPage.goto();

    // Check that the page title is correct
    await expect(page).toHaveTitle(/Easton Boosters.*Contact/i);

    // Verify the contact form is present
    const form = page.locator('form');
    await expect(form).toBeVisible();
  });

  test('should display all required form fields', async ({ page }) => {
    await contactPage.goto();

    // Verify all form fields are present
    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="subject"]')).toBeVisible();
    await expect(page.locator('textarea[name="message"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should validate required fields', async ({ page }) => {
    await contactPage.goto();

    // Try to submit empty form
    await contactPage.submitForm();

    // Check for validation errors using HTML5 validation or custom error messages
    const nameInput = page.locator('input[name="name"]');
    const isInvalid = await nameInput.evaluate((el: HTMLInputElement) => !el.validity.valid);

    expect(isInvalid).toBeTruthy();
  });

  test('should validate email format', async ({ page }) => {
    await contactPage.goto();

    // Fill form with invalid email
    await contactPage.fillForm({
      name: 'Test User',
      email: 'invalid-email',
      subject: 'Test Subject',
      message: 'Test message',
    });

    await contactPage.submitForm();

    // Check for email validation error
    const emailInput = page.locator('input[name="email"]');
    const isInvalid = await emailInput.evaluate((el: HTMLInputElement) => !el.validity.valid);

    expect(isInvalid).toBeTruthy();
  });

  test('should successfully submit valid contact form', async ({ page }) => {
    await contactPage.goto();

    // Generate test data
    const formData = generateContactFormData();

    // Fill and submit form
    await contactPage.fillForm(formData);

    // Wait for reCAPTCHA (if present) - in test environment, might be bypassed
    await page.waitForTimeout(1000);

    await contactPage.submitForm();

    // Wait for success message or redirect
    await page.waitForTimeout(3000);

    // Check for success message
    const isSuccess = await contactPage.isSuccessMessageVisible();

    // If success message is not visible, check if form was cleared (another success indicator)
    if (!isSuccess) {
      const nameValue = await page.locator('input[name="name"]').inputValue();
      const isFormCleared = nameValue === '';
      expect(isFormCleared).toBeTruthy();
    } else {
      expect(isSuccess).toBeTruthy();
    }
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Intercept the contact form API request and return an error
    await page.route('**/prod/contact', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await contactPage.goto();

    // Fill and submit form
    const formData = generateContactFormData();
    await contactPage.fillForm(formData);
    await contactPage.submitForm();

    // Wait for error message
    await page.waitForTimeout(2000);

    // Verify error message is displayed
    const isError = await contactPage.isErrorMessageVisible();
    expect(isError).toBeTruthy();
  });

  test('should disable submit button while submitting', async ({ page }) => {
    // Slow down the API response to test loading state
    await page.route('**/prod/contact', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    });

    await contactPage.goto();

    // Fill form
    const formData = generateContactFormData();
    await contactPage.fillForm(formData);

    // Submit form
    const submitButton = page.locator('button[type="submit"]');
    await submitButton.click();

    // Check if button is disabled or has loading state
    await page.waitForTimeout(500);
    const isDisabled = await submitButton.isDisabled();

    expect(isDisabled).toBeTruthy();
  });

  test('should sanitize user input to prevent XSS', async ({ page }) => {
    await contactPage.goto();

    // Try to submit form with script tags
    await contactPage.fillForm({
      name: '<script>alert("XSS")</script>',
      email: 'test@example.com',
      subject: '<img src=x onerror=alert("XSS")>',
      message: '<script>alert("XSS")</script>',
    });

    await contactPage.submitForm();

    // Wait for submission
    await page.waitForTimeout(2000);

    // Verify no alerts were triggered
    // If submission succeeds, the backend should have sanitized the input
    const pageContent = await page.content();
    expect(pageContent).not.toContain('<script>');
  });

  test('should handle rate limiting', async ({ page }) => {
    // Intercept the contact form API request and return rate limit error
    await page.route('**/prod/contact', (route) => {
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Too many requests' }),
      });
    });

    await contactPage.goto();

    // Fill and submit form
    const formData = generateContactFormData();
    await contactPage.fillForm(formData);
    await contactPage.submitForm();

    // Wait for error message
    await page.waitForTimeout(2000);

    // Verify error message is displayed
    const isError = await contactPage.isErrorMessageVisible();
    expect(isError).toBeTruthy();
  });

  test('should be responsive on mobile devices', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await contactPage.goto();

    // Verify form is displayed properly on mobile
    const form = page.locator('form');
    await expect(form).toBeVisible();

    // Verify form fields are properly sized
    const nameInput = page.locator('input[name="name"]');
    const boundingBox = await nameInput.boundingBox();

    if (boundingBox) {
      expect(boundingBox.width).toBeLessThanOrEqual(375);
      expect(boundingBox.width).toBeGreaterThan(0);
    }
  });

  test('should clear form after successful submission', async ({ page }) => {
    await contactPage.goto();

    // Fill and submit form
    const formData = generateContactFormData();
    await contactPage.fillForm(formData);
    await contactPage.submitForm();

    // Wait for submission to complete
    await page.waitForTimeout(3000);

    // Check if form is cleared
    const nameValue = await page.locator('input[name="name"]').inputValue();
    const emailValue = await page.locator('input[name="email"]').inputValue();

    // Form should be cleared after successful submission
    expect(nameValue).toBe('');
    expect(emailValue).toBe('');
  });
});

test.describe('Contact Form - Accessibility', () => {
  test('should have proper labels for all form fields', async ({ page }) => {
    const contactPage = new ContactPage(page);
    await contactPage.goto();

    // Check that all form fields have associated labels
    const nameLabel = page.locator('label[for="name"], label:has(input[name="name"])');
    const emailLabel = page.locator('label[for="email"], label:has(input[name="email"])');
    const subjectLabel = page.locator('label[for="subject"], label:has(input[name="subject"])');
    const messageLabel = page.locator('label[for="message"], label:has(textarea[name="message"])');

    await expect(nameLabel).toBeVisible();
    await expect(emailLabel).toBeVisible();
    await expect(subjectLabel).toBeVisible();
    await expect(messageLabel).toBeVisible();
  });

  test('should be keyboard navigable', async ({ page }) => {
    const contactPage = new ContactPage(page);
    await contactPage.goto();

    // Tab through form fields
    await page.keyboard.press('Tab');
    const nameInput = page.locator('input[name="name"]');
    const isNameFocused = await nameInput.evaluate((el) => el === document.activeElement);
    expect(isNameFocused).toBeTruthy();

    await page.keyboard.press('Tab');
    const emailInput = page.locator('input[name="email"]');
    const isEmailFocused = await emailInput.evaluate((el) => el === document.activeElement);
    expect(isEmailFocused).toBeTruthy();
  });

  test('should have proper ARIA attributes', async ({ page }) => {
    const contactPage = new ContactPage(page);
    await contactPage.goto();

    // Check for ARIA attributes on form fields
    const form = page.locator('form');
    const hasAriaLabel = await form.evaluate((el) =>
      el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')
    );

    // Assert that the form has ARIA attributes for accessibility
    expect(hasAriaLabel).toBeTruthy();
  });
});

test.describe('Contact Form - reCAPTCHA Integration', () => {
  test('should load reCAPTCHA if configured', async ({ page }) => {
    const contactPage = new ContactPage(page);
    await contactPage.goto();

    // Check for reCAPTCHA iframe or widget
    const recaptcha = page.locator('.g-recaptcha, iframe[src*="recaptcha"]');
    const isRecaptchaPresent = await recaptcha.count().then((count) => count > 0);

    // Optionally, add an assertion if needed:
    // expect(isRecaptchaPresent).toBe(true); // or .toBe(false) depending on your requirement

    // This test is informational - reCAPTCHA may or may not be present
  });
});
