import { describe, it, expect, vi, beforeEach } from 'vitest';
import { trackEvent, analytics } from './analytics';

describe('Analytics Utility', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();

    // Mock window.gtag
    (window as any).gtag = vi.fn();
  });

  describe('trackEvent', () => {
    it('should call gtag with correct parameters', () => {
      const event = {
        category: 'Test Category',
        action: 'test_action',
        label: 'Test Label',
        value: 1,
      };

      trackEvent(event);

      expect(window.gtag).toHaveBeenCalledWith('event', 'test_action', {
        event_category: 'Test Category',
        event_label: 'Test Label',
        value: 1,
      });
    });

    it('should work without optional parameters', () => {
      const event = {
        category: 'Test Category',
        action: 'test_action',
      };

      trackEvent(event);

      expect(window.gtag).toHaveBeenCalledWith('event', 'test_action', {
        event_category: 'Test Category',
        event_label: undefined,
        value: undefined,
      });
    });

    it('should not throw error when gtag is undefined', () => {
      delete (window as any).gtag;

      expect(() => {
        trackEvent({
          category: 'Test',
          action: 'test',
        });
      }).not.toThrow();
    });

    it('should not call gtag when window is undefined', () => {
      const originalWindow = global.window;

      // Simulate server-side rendering
      (global as any).window = undefined;

      expect(() => {
        trackEvent({
          category: 'Test',
          action: 'test',
        });
      }).not.toThrow();

      // Restore window
      (global as any).window = originalWindow;
    });
  });

  describe('analytics.formStarted', () => {
    it('should track form_started event', () => {
      analytics.formStarted();

      expect(window.gtag).toHaveBeenCalledWith('event', 'form_started', {
        event_category: 'Contact Form',
        event_label: 'User began filling out contact form',
        value: undefined,
      });
    });
  });

  describe('analytics.formSubmitted', () => {
    it('should track form_submitted event', () => {
      analytics.formSubmitted();

      expect(window.gtag).toHaveBeenCalledWith('event', 'form_submitted', {
        event_category: 'Contact Form',
        event_label: 'Contact form submission attempted',
        value: undefined,
      });
    });
  });

  describe('analytics.formSuccess', () => {
    it('should track form_success event with value', () => {
      analytics.formSuccess();

      expect(window.gtag).toHaveBeenCalledWith('event', 'form_success', {
        event_category: 'Contact Form',
        event_label: 'Contact form submitted successfully',
        value: 1,
      });
    });
  });

  describe('analytics.formError', () => {
    it('should track form_error event with error message', () => {
      const errorMessage = 'Invalid email format';
      analytics.formError(errorMessage);

      expect(window.gtag).toHaveBeenCalledWith('event', 'form_error', {
        event_category: 'Contact Form',
        event_label: errorMessage,
        value: undefined,
      });
    });

    it('should handle empty error message', () => {
      analytics.formError('');

      expect(window.gtag).toHaveBeenCalledWith('event', 'form_error', {
        event_category: 'Contact Form',
        event_label: '',
        value: undefined,
      });
    });
  });

  describe('analytics.formValidationError', () => {
    it('should track validation_error event with field name', () => {
      analytics.formValidationError('email');

      expect(window.gtag).toHaveBeenCalledWith('event', 'validation_error', {
        event_category: 'Contact Form',
        event_label: 'Field: email',
        value: undefined,
      });
    });
  });

  describe('analytics.recaptchaSuccess', () => {
    it('should track recaptcha_success event', () => {
      analytics.recaptchaSuccess();

      expect(window.gtag).toHaveBeenCalledWith('event', 'recaptcha_success', {
        event_category: 'Security',
        event_label: 'reCAPTCHA verification passed',
        value: undefined,
      });
    });
  });

  describe('analytics.recaptchaFailed', () => {
    it('should track recaptcha_failed event', () => {
      analytics.recaptchaFailed();

      expect(window.gtag).toHaveBeenCalledWith('event', 'recaptcha_failed', {
        event_category: 'Security',
        event_label: 'reCAPTCHA verification failed',
        value: undefined,
      });
    });
  });

  describe('analytics.pageView', () => {
    it('should track page_view event with page name', () => {
      const pageName = 'Contact Page';
      analytics.pageView(pageName);

      expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', {
        event_category: 'Navigation',
        event_label: pageName,
        value: undefined,
      });
    });
  });

  describe('multiple events', () => {
    it('should track multiple events in sequence', () => {
      analytics.formStarted();
      analytics.formSubmitted();
      analytics.formSuccess();

      expect(window.gtag).toHaveBeenCalledTimes(3);

      expect(window.gtag).toHaveBeenNthCalledWith(1, 'event', 'form_started', expect.any(Object));
      expect(window.gtag).toHaveBeenNthCalledWith(2, 'event', 'form_submitted', expect.any(Object));
      expect(window.gtag).toHaveBeenNthCalledWith(3, 'event', 'form_success', expect.any(Object));
    });

    it('should handle error after success', () => {
      analytics.formStarted();
      analytics.formSubmitted();
      analytics.formError('Network error');

      expect(window.gtag).toHaveBeenCalledTimes(3);

      const lastCall = (window.gtag as any).mock.calls[2];
      expect(lastCall[0]).toBe('event');
      expect(lastCall[1]).toBe('form_error');
      expect(lastCall[2].event_label).toBe('Network error');
    });
  });

  describe('gtag availability', () => {
    it('should handle gtag being added after page load', () => {
      delete (window as any).gtag;

      // First call without gtag
      analytics.formStarted();

      // Add gtag
      (window as any).gtag = vi.fn();

      // Second call with gtag
      analytics.formSuccess();

      expect(window.gtag).toHaveBeenCalledTimes(1);
      expect(window.gtag).toHaveBeenCalledWith('event', 'form_success', expect.any(Object));
    });
  });
});
