# Easton Boosters Website - Admin User Guide

## Table of Contents
1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Photo Gallery Management](#photo-gallery-management)
4. [About Page Content Management](#about-page-content-management)
5. [Contact Form Submissions](#contact-form-submissions)
6. [Security & Best Practices](#security--best-practices)
7. [Troubleshooting](#troubleshooting)

## Introduction

Welcome to the Easton Boosters Website Admin Dashboard! This guide will help you manage the website's photo gallery, About page content, and contact form submissions.

### What You Can Do

As an admin, you can:
- Upload and manage photos in the photo gallery
- Edit the organization's mission statement
- Add, edit, or remove board member information
- View and export contact form submissions to Google Sheets or CSV

### Who Can Access the Admin Dashboard

Only users with an **@eastonboosters.org** email address can access the admin dashboard. This ensures that only authorized board members can make changes to the website.

## Getting Started

### Accessing the Admin Dashboard

1. Navigate to: **https://eastonboosters.org/admin**
2. Click the **"Sign in with Google"** button
3. Select your **@eastonboosters.org** Google account
4. You'll be redirected to the admin dashboard

### Dashboard Overview

The admin dashboard has three tabs:
- **Contact Submissions**: View and export contact form submissions
- **Photo Gallery**: Upload and manage photos
- **About Page**: Edit mission statement and board member information

Click on any tab to access that feature.

### Signing Out

Click the **"Sign Out"** button in the top-right corner when you're finished.

## Photo Gallery Management

### Uploading Photos

1. Go to the **"Photo Gallery"** tab
2. Click the **"Upload Photo"** button
3. Select an image from your computer (JPG, PNG, or GIF)
4. Wait for the upload to complete (you'll see a progress bar)

**Important Notes:**
- Photos must be less than 10MB in size
- Photos will be automatically resized to 1920x1080 pixels (maintaining aspect ratio)
- Only upload photos you have permission to use
- The photo will appear on the public gallery page immediately after upload

### Viewing Photos

- All uploaded photos are displayed in a grid
- Click on any photo to see it in full size
- The preview shows the filename and upload date

### Deleting Photos

1. Find the photo you want to delete
2. Click the red trash icon on the photo card
3. Confirm the deletion in the popup dialog
4. The photo will be permanently removed from both the admin view and public gallery

**⚠️ Warning:** Deleted photos cannot be recovered. Make sure you want to delete the photo before confirming.

### Photo Best Practices

- **Image Quality**: Upload high-quality photos for the best display
- **File Names**: Use descriptive file names (e.g., "2024-soccer-championship.jpg")
- **Content**: Only upload appropriate photos related to Easton Boosters activities
- **Copyright**: Ensure you have permission to use all photos
- **Privacy**: Avoid uploading photos with sensitive information

## About Page Content Management

### Editing the Mission Statement

1. Go to the **"About Page"** tab
2. Find the **"Mission Statement"** section
3. Click in the text box to edit the mission statement
4. Make your changes
5. Click **"Save Changes"** at the top right
6. Your changes will appear on the public About page immediately

### Managing Board Members

#### Adding a New Board Member

1. Go to the **"About Page"** tab
2. Scroll to the **"Board Members"** section
3. Click **"Add Member"**
4. Fill in the form:
   - **Name**: Full name (required)
   - **Role**: Position (e.g., "President", "Vice President") (required)
   - **Biography**: Brief description (optional but recommended)
5. Click **"Add"**
6. Click **"Save Changes"** to publish

#### Editing a Board Member

1. Find the board member you want to edit
2. Click the pencil icon on their card
3. Update the information in the form
4. Click **"Update"**
5. Click **"Save Changes"** to publish

#### Removing a Board Member

1. Find the board member you want to remove
2. Click the red trash icon on their card
3. Click **"Save Changes"** to publish the change

**Note:** Changes to the About page are not published until you click the "Save Changes" button at the top of the page.

## Contact Form Submissions

### Viewing Submissions

1. Go to the **"Contact Submissions"** tab
2. All submissions are displayed in a table showing:
   - Date submitted
   - Name of submitter
   - Email address
   - Message preview (hover to see more)
   - Status

### Searching Submissions

Use the search box at the top to filter submissions by:
- Name
- Email address
- Message content

### Exporting Submissions

#### Export to CSV

1. Click **"Export CSV"** button
2. A CSV file will download to your computer
3. Open with Excel, Google Sheets, or any spreadsheet program

#### Export to Google Sheets

1. Click **"Export to Sheets"** button
2. Sign in with your Google account (if prompted)
3. Grant permission for the website to create spreadsheets
4. A new Google Sheet will be created in your Google Drive
5. Click **"Open Google Sheet"** to view it

**Benefits of Google Sheets:**
- Automatically formatted with header row
- Color-coded headers (blue background, white text)
- Auto-resized columns for easy reading
- Saved in your Google Drive for easy access later

### Refreshing the List

Click the **"Refresh"** button to reload the latest submissions from the database.

## Security & Best Practices

### Authentication

- **Domain Restriction**: Only @eastonboosters.org accounts can access admin features
- **OAuth 2.0**: Authentication is handled securely through Google
- **Token-Based**: Each API request includes a secure token that expires after use
- **No Password Storage**: Your Google password is never stored or seen by our website

### Data Privacy

- Contact form submissions are stored for 90 days
- Submissions are encrypted at rest in AWS DynamoDB
- Only authorized admins can view submissions
- Export data responsibly and don't share personal information unnecessarily

### Account Security

- **Use a Strong Password**: Ensure your @eastonboosters.org Google account has a strong password
- **Enable 2FA**: Enable two-factor authentication on your Google account
- **Sign Out**: Always sign out when using a shared computer
- **Report Issues**: If you notice anything unusual, contact the website administrator immediately

### Content Guidelines

- **Professional Content**: Ensure all content reflects positively on the organization
- **Accuracy**: Double-check information before publishing
- **Copyright**: Only use images and content you have permission to use
- **Privacy**: Don't include personal information (phone numbers, home addresses) without consent

## Troubleshooting

### I can't sign in

**Problem**: "Access denied" error when signing in

**Solutions**:
1. Make sure you're using an @eastonboosters.org email address
2. Try a different browser (Chrome, Firefox, Safari, Edge)
3. Clear your browser cache and cookies
4. Try signing out of all Google accounts and signing in again
5. Make sure you have internet connectivity

### Photos won't upload

**Problem**: Photo upload fails or shows an error

**Solutions**:
1. Check that the file is less than 10MB
2. Make sure it's an image file (JPG, PNG, or GIF)
3. Try refreshing the page and uploading again
4. Check your internet connection
5. Try a different photo to see if it's file-specific

### Changes aren't appearing on the public website

**Problem**: Updates to About page or photos don't show on the public site

**Solutions**:
1. Make sure you clicked "Save Changes" (for About page)
2. Wait 1-2 minutes for changes to propagate
3. Clear your browser cache (or try an incognito/private window)
4. Check that you're viewing https://eastonboosters.org (not a local development version)

### Export to Google Sheets doesn't work

**Problem**: Can't create or open Google Sheets

**Solutions**:
1. Make sure you're signed into a Google account
2. Grant the requested permissions when prompted
3. Check that you have space in your Google Drive
4. Try exporting to CSV instead as a backup option

### Page is loading slowly

**Solutions**:
1. Check your internet connection speed
2. Close other browser tabs
3. Try refreshing the page
4. Try a different browser
5. The first load after changes may be slower due to CDN caching

### Still Having Issues?

If you're still experiencing problems:

1. **Take a Screenshot**: Capture what you're seeing
2. **Note the Details**: What were you trying to do? What happened instead?
3. **Contact Support**: Email your technical administrator with:
   - Description of the problem
   - Screenshot (if applicable)
   - Browser and operating system you're using
   - Time when the issue occurred

## Additional Resources

### Technical Information

- **Website**: https://eastonboosters.org
- **Admin Dashboard**: https://eastonboosters.org/admin
- **Photo Storage**: Amazon S3 with CloudFront CDN
- **Database**: Amazon DynamoDB
- **Authentication**: Google OAuth 2.0

### For Developers

Technical documentation and code are available at:
- GitHub Repository: [EastonBoosters/website](https://github.com/EastonBoosters/website)
- AWS Infrastructure: CloudFormation templates in `/aws` directory

---

**Last Updated**: October 2025
**Document Version**: 1.0

For questions or assistance, contact your website administrator.
