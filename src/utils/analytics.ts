// Google Analytics 4 Event Tracking Utility

interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
}

/**
 * Send an event to Google Analytics
 * Requires Google Analytics gtag script to be loaded
 */
export const trackEvent = (event: AnalyticsEvent): void => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', event.action, {
      event_category: event.category,
      event_label: event.label,
      value: event.value,
    });
  }
};

/**
 * Track contact form events
 */
export const analytics = {
  // Form interaction events
  formStarted: () => {
    trackEvent({
      category: 'Contact Form',
      action: 'form_started',
      label: 'User began filling out contact form',
    });
  },

  formSubmitted: () => {
    trackEvent({
      category: 'Contact Form',
      action: 'form_submitted',
      label: 'Contact form submission attempted',
    });
  },

  formSuccess: () => {
    trackEvent({
      category: 'Contact Form',
      action: 'form_success',
      label: 'Contact form submitted successfully',
      value: 1,
    });
  },

  formError: (errorMessage: string) => {
    trackEvent({
      category: 'Contact Form',
      action: 'form_error',
      label: errorMessage,
    });
  },

  formValidationError: (field: string) => {
    trackEvent({
      category: 'Contact Form',
      action: 'validation_error',
      label: `Field: ${field}`,
    });
  },

  // Navigation events
  pageView: (pageName: string) => {
    trackEvent({
      category: 'Navigation',
      action: 'page_view',
      label: pageName,
    });
  },

  linkClick: (linkName: string, destination: string) => {
    trackEvent({
      category: 'Navigation',
      action: 'link_click',
      label: `${linkName} -> ${destination}`,
    });
  },

  // reCAPTCHA events
  recaptchaSuccess: () => {
    trackEvent({
      category: 'Security',
      action: 'recaptcha_success',
      label: 'reCAPTCHA verification passed',
    });
  },

  recaptchaFailed: () => {
    trackEvent({
      category: 'Security',
      action: 'recaptcha_failed',
      label: 'reCAPTCHA verification failed',
    });
  },
};

// TypeScript declaration for gtag
declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'set',
      targetId: string,
      config?: Record<string, any>
    ) => void;
  }
}
