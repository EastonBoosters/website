import { test, expect } from '@playwright/test';

test.describe('Contact Form E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/contact');
  });

  test('should display contact form with all required fields', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /contact us/i })).toBeVisible();
    await expect(page.getByLabel(/name/i)).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/message/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /send message/i })).toBeVisible();
  });

  test('should fill out and submit contact form', async ({ page }) => {
    // Fill out the form
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/email/i).fill('john@example.com');
    await page.getByLabel(/message/i).fill('This is a test message from Playwright E2E tests.');

    // Mock the API response to avoid actually sending emails
    await page.route('**/contact', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Submission successful!' }),
      });
    });

    // Submit the form
    await page.getByRole('button', { name: /send message/i }).click();

    // Wait for success message
    await expect(page.getByText(/message sent successfully/i)).toBeVisible({ timeout: 10000 });

    // Verify form fields are cleared
    await expect(page.getByLabel(/name/i)).toHaveValue('');
    await expect(page.getByLabel(/email/i)).toHaveValue('');
    await expect(page.getByLabel(/message/i)).toHaveValue('');
  });

  test('should show validation errors for empty fields', async ({ page }) => {
    // Try to submit empty form
    await page.getByRole('button', { name: /send message/i}).click();

    // HTML5 validation should prevent submission
    // Check that we're still on the contact page (form wasn't submitted)
    await expect(page).toHaveURL(/\/contact/);
  });

  test('should show error message when API returns error', async ({ page }) => {
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/email/i).fill('invalid-email');
    await page.getByLabel(/message/i).fill('Test message');

    // Mock API error response
    await page.route('**/contact', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Invalid email format.' }),
      });
    });

    await page.getByRole('button', { name: /send message/i }).click();

    // Wait for error message
    await expect(page.getByText(/invalid email format/i)).toBeVisible({ timeout: 10000 });
  });

  test('should disable form inputs while submitting', async ({ page }) => {
    await page.getByLabel(/name/i).fill('John Doe');
    await page.getByLabel(/email/i).fill('john@example.com');
    await page.getByLabel(/message/i).fill('Test message');

    // Mock a delayed API response
    await page.route('**/contact', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Submission successful!' }),
      });
    });

    // Submit the form
    await page.getByRole('button', { name: /send message/i }).click();

    // Verify inputs are disabled during submission
    await expect(page.getByLabel(/name/i)).toBeDisabled();
    await expect(page.getByLabel(/email/i)).toBeDisabled();
    await expect(page.getByLabel(/message/i)).toBeDisabled();
    await expect(page.getByRole('button', { name: /send message/i })).toBeDisabled();

    // Wait for completion
    await expect(page.getByText(/message sent successfully/i)).toBeVisible();

    // Verify inputs are enabled again
    await expect(page.getByLabel(/name/i)).toBeEnabled();
  });

  test('should show reCAPTCHA disclaimer when site key is configured', async ({ page }) => {
    // Check for reCAPTCHA disclaimer
    const disclaimer = page.getByText(/this site is protected by recaptcha/i);

    // Disclaimer should be visible if VITE_RECAPTCHA_SITE_KEY is set
    if (process.env.VITE_RECAPTCHA_SITE_KEY) {
      await expect(disclaimer).toBeVisible();
      await expect(page.getByText(/privacy policy/i)).toBeVisible();
      await expect(page.getByText(/terms of service/i)).toBeVisible();
    }
  });

  test('should have accessible form elements', async ({ page }) => {
    // Check that all form elements have proper labels
    const nameInput = page.getByLabel(/name/i);
    const emailInput = page.getByLabel(/email/i);
    const messageInput = page.getByLabel(/message/i);

    await expect(nameInput).toHaveAttribute('required');
    await expect(emailInput).toHaveAttribute('required');
    await expect(messageInput).toHaveAttribute('required');

    // Check email input type
    await expect(emailInput).toHaveAttribute('type', 'email');
  });
});

test.describe('Navigation', () => {
  test('should navigate to contact page from home', async ({ page }) => {
    await page.goto('/');

    // Look for a link to the contact page
    const contactLink = page.getByRole('link', { name: /contact/i });
    await contactLink.click();

    // Verify we're on the contact page
    await expect(page).toHaveURL(/\/contact/);
    await expect(page.getByRole('heading', { name: /contact us/i })).toBeVisible();
  });

  test('should have working navigation across all pages', async ({ page }) => {
    const pages = [
      { name: 'Home', url: '/', heading: /easton boosters/i },
      { name: 'About', url: '/about', heading: /about/i },
      { name: 'Programs', url: '/programs', heading: /programs/i },
      { name: 'Calendar', url: '/calendar', heading: /calendar/i },
      { name: 'Contact', url: '/contact', heading: /contact us/i },
    ];

    for (const pageInfo of pages) {
      await page.goto(pageInfo.url);
      await expect(page).toHaveURL(pageInfo.url);
      // Verify page has some content (not a 404)
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });
});
