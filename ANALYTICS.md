# Google Analytics Setup

This document explains how to set up and use Google Analytics 4 with the Easton Boosters website.

## Overview

The website tracks key user interactions and form events using Google Analytics 4 (GA4). Events are tracked for:
- Contact form interactions (started, submitted, success, errors)
- Page views
- Navigation clicks
- reCAPTCHA events

## Setup Instructions

### 1. Create Google Analytics 4 Property

1. Go to [Google Analytics](https://analytics.google.com/)
2. Click **Admin** (gear icon in bottom left)
3. Click **Create Property**
4. Enter property details:
   - Property name: "Easton Boosters Website"
   - Time zone: Your timezone
   - Currency: USD
5. Click **Next** and complete the setup wizard

### 2. Get Your Measurement ID

1. In Google Analytics, go to **Admin** > **Data Streams**
2. Click on your web data stream
3. Copy the **Measurement ID** (format: `G-XXXXXXXXXX`)

### 3. Add Google Analytics to Website

Add the Google Analytics script to your `index.html` file in the `<head>` section:

```html
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

Replace `G-XXXXXXXXXX` with your actual Measurement ID.

### 4. Deploy and Test

1. Deploy the changes to your website
2. Visit your website and interact with the contact form
3. In Google Analytics, go to **Reports** > **Realtime** to see events in real-time

## Tracked Events

### Contact Form Events

| Event Name | When It Fires | Parameters |
|------------|---------------|------------|
| `form_started` | User focuses on first form field | category: "Contact Form" |
| `form_submitted` | User clicks submit button | category: "Contact Form" |
| `form_success` | Form submission succeeds | category: "Contact Form", value: 1 |
| `form_error` | Form submission fails | category: "Contact Form", label: error message |
| `validation_error` | Form validation fails | category: "Contact Form", label: field name |

### Security Events

| Event Name | When It Fires | Parameters |
|------------|---------------|------------|
| `recaptcha_success` | reCAPTCHA verification passes | category: "Security" |
| `recaptcha_failed` | reCAPTCHA verification fails | category: "Security" |

### Navigation Events

| Event Name | When It Fires | Parameters |
|------------|---------------|------------|
| `page_view` | User views a page | category: "Navigation", label: page name |
| `link_click` | User clicks a navigation link | category: "Navigation", label: link details |

## Creating Custom Reports

### Contact Form Success Rate

1. In Google Analytics, go to **Explore** > **Free Form**
2. Add dimensions: `Event name`
3. Add metrics: `Event count`
4. Add filter: `Event name` contains `form_`
5. Create calculated field for success rate:
   ```
   Success Rate = (form_success count / form_submitted count) * 100
   ```

### Form Abandonment Rate

Track how many users start the form but don't submit:

```
Abandonment Rate = ((form_started - form_submitted) / form_started) * 100
```

### Most Common Errors

1. Add dimension: `Event label`
2. Add filter: `Event name` = `form_error`
3. Sort by `Event count` descending

## Using Analytics Data

### Monitor Form Performance

Check these metrics regularly:
- **Submission success rate**: Should be > 95%
- **Error rate**: Should be < 5%
- **Abandonment rate**: Lower is better (< 30%)

### Identify Issues

If you see:
- **High error rate**: Check CloudWatch logs for specific errors
- **High abandonment**: Consider simplifying the form
- **Low submission rate**: Check if form is easy to find

### A/B Testing Ideas

Use analytics to test:
- Different form field layouts
- Various call-to-action button text
- Form placement on the page
- Additional/fewer required fields

## Privacy Considerations

### GDPR Compliance

- Google Analytics is configured to anonymize IPs automatically
- No PII (names, emails) is sent to Google Analytics
- Only event names and generic error messages are tracked

### Cookie Consent

Consider adding a cookie consent banner if required by your jurisdiction:

```javascript
// Example: Only initialize GA after consent
if (userHasConsented()) {
  gtag('config', 'G-XXXXXXXXXX');
}
```

## Troubleshooting

### Events Not Showing Up

1. **Check Real-time Reports**: Go to Reports > Realtime > Event count by Event name
2. **Verify gtag is loaded**: Open browser console and type `window.gtag`
3. **Check for errors**: Look for console errors related to gtag
4. **Disable ad blockers**: Some ad blockers prevent analytics

### Testing Locally

Analytics events will fire during local development. To see them:

1. Open browser DevTools > Network tab
2. Filter by "collect" or "analytics"
3. You should see requests to `www.google-analytics.com`

Or use the [Google Analytics Debugger](https://chrome.google.com/webstore/detail/google-analytics-debugger) Chrome extension.

## Custom Event Tracking

To track additional events, use the analytics utility:

```typescript
import { trackEvent } from './utils/analytics';

// Track a custom event
trackEvent({
  category: 'User Interaction',
  action: 'button_click',
  label: 'Download Brochure',
  value: 1
});
```

Or use the pre-built analytics functions:

```typescript
import { analytics } from './utils/analytics';

analytics.formSuccess();
analytics.formError('Invalid email');
analytics.pageView('About Page');
```

## Resources

- [Google Analytics 4 Documentation](https://support.google.com/analytics/answer/10089681)
- [GA4 Event Tracking](https://developers.google.com/analytics/devguides/collection/ga4/events)
- [GA4 Reports](https://support.google.com/analytics/answer/9212670)
- [Privacy & GDPR](https://support.google.com/analytics/answer/9019185)

## Support

For issues with analytics tracking:
1. Check browser console for JavaScript errors
2. Verify gtag script is loaded in index.html
3. Test events in Realtime reports
4. Review CloudWatch logs for form errors
