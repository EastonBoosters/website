# Easton Boosters Website - Feature Roadmap

This document contains detailed implementation plans for upcoming features. Each feature includes technical specifications, implementation steps, testing requirements, and deployment procedures.

---

## Table of Contents

1. [Photo Categories/Albums](#1-photo-categoriesalbums)
2. [Image Metadata](#2-image-metadata)
3. [Photo Approval Workflow](#3-photo-approval-workflow)
4. [TypeScript Lambdas](#4-typescript-lambdas)
5. [Automated Testing](#5-automated-testing)
6. [CI/CD Pipeline - Staging Environment](#6-cicd-pipeline---staging-environment)
7. [Image Optimization](#7-image-optimization)
8. [Progressive Web App](#8-progressive-web-app)
9. [Dark Mode](#9-dark-mode)
10. [Accessibility Improvements](#10-accessibility-improvements)
11. [Mobile App](#11-mobile-app)
12. [Checkout and Member Management](#12-checkout-and-member-management)

---

## 1. Automated Testing

**Status:** TODO
**Priority:** High (Priority #1)
**Estimated Effort:** 5-7 days

### Description
Organize photos by sport, season, or event to improve user experience and photo discoverability.

### Technical Approach

#### Database Schema Changes (DynamoDB)
- Add `category` field to PhotosTable (String, e.g., "football", "basketball", "fundraiser")
- Add `album` field to PhotosTable (String, e.g., "Fall 2025", "Homecoming 2025")
- Add `tags` field to PhotosTable (StringSet for multiple tags)
- Create GSI (Global Secondary Index) on `category` for efficient queries
- Create GSI on `album` for album-based queries

#### Backend Changes
**Files to modify:**
- `aws/admin-template.yaml`:
  - Add GSI definitions to PhotosTable
  - Add category and album management endpoints
- `aws/lambda/photo-management/index.mjs`:
  - Add `GET /admin/categories` - List all categories
  - Add `POST /admin/categories` - Create new category
  - Add `GET /admin/albums` - List all albums
  - Add `POST /admin/albums` - Create new album
  - Update `POST /admin/photos/confirm` to accept category and album
  - Add `GET /photos?category={category}` - Filter by category
  - Add `GET /photos?album={album}` - Filter by album
  - Update `listPhotos()` function to support filtering

#### Frontend Changes
**Files to create:**
- `src/components/admin/CategoryManager.tsx` - CRUD for categories
- `src/components/admin/AlbumManager.tsx` - CRUD for albums

**Files to modify:**
- `src/components/admin/AdminPhotos.tsx`:
  - Add category/album selection dropdowns in upload form
  - Add bulk edit capability to assign category/album to multiple photos
- `src/pages/Photos.tsx`:
  - Add category filter dropdown
  - Add album filter dropdown
  - Add breadcrumb navigation
  - Update `loadPhotos()` to support query parameters
- `src/components/admin/Dashboard.tsx`:
  - Add new tabs for category and album management

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/photo-categories-albums
   ```

2. **Update DynamoDB schema:**
   - Modify `aws/admin-template.yaml` to add GSIs
   - Deploy stack: `aws cloudformation deploy --template-file aws/admin-template.yaml --stack-name easton-boosters-admin --capabilities CAPABILITY_IAM`

3. **Backend implementation:**
   - Update Lambda function with new endpoints
   - Add input validation for category/album names
   - Add unit tests for new functions

4. **Frontend implementation:**
   - Create category and album management components
   - Update photo upload form
   - Add filtering UI to public photos page

5. **Testing:**
   - Unit tests for Lambda functions (Jest)
   - Integration tests for API endpoints
   - E2E tests for category/album workflows (Playwright)
   - Manual testing of all CRUD operations

6. **Documentation:**
   - Update `ADMIN_USER_GUIDE.md` with category/album instructions
   - Update `ADMIN_TECHNICAL_DOCUMENTATION.md` with schema changes
   - Add API documentation for new endpoints

7. **Create Pull Request:**
   ```bash
   git add .
   git commit -m "feat: add photo categories and albums

   - Add category and album fields to DynamoDB schema
   - Create GSIs for efficient category/album queries
   - Add admin UI for category/album management
   - Add filtering to public photos page
   - Include comprehensive tests

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>"
   git push origin feature/photo-categories-albums
   gh pr create --title "feat: add photo categories and albums" --body "Implements photo organization by categories and albums"
   ```

8. **Deployment:**
   - Merge PR to main
   - GitHub Actions will automatically deploy
   - Verify deployment in production
   - Monitor CloudWatch logs for errors

### Testing Checklist
- [ ] Unit tests pass (`npm test`)
- [ ] Integration tests pass
- [ ] Can create/edit/delete categories
- [ ] Can create/edit/delete albums
- [ ] Can assign category to photo during upload
- [ ] Can assign album to photo during upload
- [ ] Can bulk edit photo categories/albums
- [ ] Public page filters by category correctly
- [ ] Public page filters by album correctly
- [ ] Admin section shows category/album stats

### Rollback Plan
If issues arise:
```bash
aws cloudformation deploy --template-file aws/admin-template.yaml --stack-name easton-boosters-admin --capabilities CAPABILITY_IAM --parameter-overrides $(git show HEAD~1:aws/admin-template.yaml)
```

---

## 2. Image Metadata

**Status:** TODO
**Priority:** Medium
**Estimated Effort:** 2-3 days

### Description
Capture and display rich metadata for photos: date taken, location, photographer, caption.

### Technical Approach

#### Database Schema Changes (DynamoDB)
- Add `dateTaken` field (ISO 8601 string)
- Add `location` field (String, e.g., "Easton High School Stadium")
- Add `photographer` field (String)
- Add `caption` field (String, max 500 chars)
- Add `exifData` field (Map, for storing EXIF metadata from original image)

#### Backend Changes
**Files to modify:**
- `aws/lambda/photo-management/index.mjs`:
  - Update `savePhotoMetadata()` to accept additional fields
  - Add EXIF extraction using `exif-parser` npm package
  - Update `POST /admin/photos/confirm` endpoint
  - Update `PUT /admin/photos/{photoId}` endpoint for editing metadata

**New dependencies:**
```json
{
  "exif-parser": "^0.1.12"
}
```

#### Frontend Changes
**Files to modify:**
- `src/components/admin/AdminPhotos.tsx`:
  - Add metadata fields to upload form (location, photographer, caption)
  - Add date picker for date taken (use MUI DatePicker)
  - Display EXIF data in photo preview dialog
  - Add edit metadata button
- `src/pages/Photos.tsx`:
  - Display caption on hover/click
  - Show photographer credit
  - Show date taken
  - Add metadata search/filter

**Files to create:**
- `src/components/admin/PhotoMetadataEditor.tsx` - Dialog for editing metadata
- `src/components/PhotoMetadata.tsx` - Display component for public view

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/photo-metadata
   ```

2. **Backend implementation:**
   - Install `exif-parser` in Lambda
   - Update Lambda to extract EXIF from uploaded images
   - Add metadata fields to DynamoDB operations
   - Add input validation (caption max length, date format)

3. **Frontend implementation:**
   - Add metadata form fields to upload dialog
   - Create metadata editor component
   - Display metadata in photo gallery
   - Add metadata to photo detail view

4. **Testing:**
   - Unit tests for EXIF extraction
   - Integration tests for metadata CRUD
   - E2E tests for upload with metadata
   - Test with various image formats (JPEG, PNG, WebP)
   - Test special characters in captions

5. **Documentation:**
   - Update admin user guide with metadata instructions
   - Document EXIF fields captured
   - Add examples of good captions

6. **Create Pull Request:**
   ```bash
   git add .
   git commit -m "feat: add photo metadata support

   - Extract EXIF data from uploaded images
   - Add metadata fields (date, location, photographer, caption)
   - Create metadata editor UI
   - Display metadata in public gallery

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>"
   git push origin feature/photo-metadata
   gh pr create --title "feat: add photo metadata support" --body "Captures and displays rich metadata for photos"
   ```

7. **Deployment:**
   - Merge PR to main
   - Automated deployment via GitHub Actions
   - Verify EXIF extraction works
   - Test metadata display

### Testing Checklist
- [ ] Unit tests pass
- [ ] EXIF extraction works for JPEG images
- [ ] Can add metadata during upload
- [ ] Can edit metadata after upload
- [ ] Caption displays correctly
- [ ] Photographer credit shows
- [ ] Date taken displays in correct format
- [ ] Special characters handled correctly
- [ ] Long captions don't break layout

---

## 3. Photo Approval Workflow

**Status:** TODO
**Priority:** High
**Estimated Effort:** 5-7 days

### Description
Implement multi-stage workflow: Submit → Review → Approve → Publish. Allow non-admin users to submit photos for board approval.

### Technical Approach

#### Database Schema Changes (DynamoDB)
- Add `status` field to PhotosTable (String: "draft", "submitted", "approved", "rejected", "published")
- Add `submittedBy` field (String: email of submitter)
- Add `reviewedBy` field (String: email of reviewer)
- Add `reviewedAt` field (ISO 8601 timestamp)
- Add `rejectionReason` field (String, optional)
- Create GSI on `status` for filtering pending approvals

#### Authentication Changes
- Extend Google OAuth to support any authenticated user (not just @eastonboosters.org)
- Add role-based access control (RBAC):
  - `submitter`: Can upload photos (any authenticated user)
  - `reviewer`: Can approve/reject photos (board members only)
  - `admin`: Full access (board members only)

#### Backend Changes
**Files to modify:**
- `aws/admin-template.yaml`:
  - Add GSI on status
  - Add new endpoints for submission workflow
- `aws/lambda/photo-management/index.mjs`:
  - Add `POST /submit/photos/upload` - Public photo submission endpoint
  - Add `GET /admin/photos/pending` - List pending approvals
  - Add `PUT /admin/photos/{photoId}/approve` - Approve photo
  - Add `PUT /admin/photos/{photoId}/reject` - Reject photo
  - Add `PUT /admin/photos/{photoId}/publish` - Publish approved photo
  - Update `verifyGoogleToken()` to support non-domain users
  - Add role checking middleware

**Files to create:**
- `aws/lambda/photo-management/roles.mjs` - RBAC helper functions

#### Frontend Changes
**Files to create:**
- `src/pages/SubmitPhoto.tsx` - Public photo submission page
- `src/components/admin/ApprovalQueue.tsx` - Photo approval interface
- `src/components/admin/PhotoReview.tsx` - Individual photo review component

**Files to modify:**
- `src/App.tsx`:
  - Add `/submit` route for photo submissions
- `src/components/admin/Dashboard.tsx`:
  - Add "Pending Approvals" tab with count badge
- `src/components/Navigation.tsx`:
  - Add "Submit Photo" link for authenticated users

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/photo-approval-workflow
   ```

2. **Update authentication:**
   - Modify Lambda to accept any Google account
   - Implement RBAC with hardcoded list of admin emails
   - Add role checking functions

3. **Backend implementation:**
   - Add status field to schema
   - Implement approval workflow endpoints
   - Add email notifications (SES) for status changes

4. **Frontend implementation:**
   - Create public submission page
   - Create approval queue UI
   - Add approve/reject buttons with confirmation dialogs
   - Add rejection reason input

5. **Testing:**
   - Unit tests for RBAC functions
   - Integration tests for workflow endpoints
   - E2E tests for complete workflow
   - Test unauthorized access attempts
   - Test email notifications

6. **Documentation:**
   - Update admin guide with approval workflow
   - Create submitter guide for public users
   - Document RBAC configuration

7. **Create Pull Request:**
   ```bash
   git add .
   git commit -m "feat: add photo approval workflow

   - Implement Submit → Review → Approve → Publish workflow
   - Add RBAC with submitter/reviewer/admin roles
   - Create approval queue UI for admins
   - Add public photo submission page
   - Send email notifications on status changes

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>"
   git push origin feature/photo-approval-workflow
   gh pr create --title "feat: add photo approval workflow" --body "Implements multi-stage photo approval process"
   ```

8. **Deployment:**
   - Merge PR to main
   - Configure SES for email notifications
   - Test complete workflow
   - Monitor approval queue performance

### Testing Checklist
- [ ] Non-admin users can submit photos
- [ ] Submitted photos appear in approval queue
- [ ] Admins can approve photos
- [ ] Admins can reject photos with reason
- [ ] Approved photos can be published
- [ ] Published photos appear on public page
- [ ] Email notifications sent correctly
- [ ] Unauthorized users cannot access admin endpoints
- [ ] Status transitions validated correctly

---

## 4. TypeScript Lambdas

**Status:** TODO
**Priority:** Medium
**Estimated Effort:** 3-4 days

### Description
Convert all JavaScript Lambda functions to TypeScript for better type safety, IDE support, and maintainability.

### Technical Approach

#### Build Configuration
**Files to create:**
- `aws/lambda/photo-management/tsconfig.json`
- `aws/lambda/content-management/tsconfig.json`
- `aws/lambda/contact-form/tsconfig.json`

**New dependencies:**
```json
{
  "@types/node": "^20.0.0",
  "@types/aws-lambda": "^8.10.0",
  "typescript": "^5.3.0",
  "esbuild": "^0.19.0"
}
```

#### Lambda Functions to Convert
1. **photo-management** (`index.mjs` → `index.ts`)
2. **content-management** (`index.mjs` → `index.ts`)
3. **contact-form** (`index.js` → `index.ts`)

#### Type Definitions to Create
**Files to create:**
- `aws/lambda/shared/types.ts`:
  - `Photo` interface
  - `User` interface
  - `ApiResponse` interface
  - `PhotoMetadata` interface
  - `ContentItem` interface
  - `ContactSubmission` interface

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/typescript-lambdas
   ```

2. **Setup TypeScript configuration:**
   - Create `tsconfig.json` for each Lambda
   - Install TypeScript and type definitions
   - Configure esbuild for Lambda bundling

3. **Create shared types:**
   - Define all interfaces in shared types file
   - Export common types for reuse

4. **Convert photo-management Lambda:**
   - Rename `index.mjs` to `index.ts`
   - Add type annotations to all functions
   - Add interfaces for request/response types
   - Fix any type errors

5. **Convert content-management Lambda:**
   - Same process as photo-management

6. **Convert contact-form Lambda:**
   - Same process

7. **Update build process:**
   - Modify GitHub Actions workflow to build TypeScript
   - Use esbuild to bundle Lambda code
   - Update local development scripts

8. **Testing:**
   - All existing tests must pass
   - Add type checking to CI pipeline
   - Verify Lambda functions work identically

9. **Documentation:**
   - Update technical docs with TypeScript setup
   - Document build process
   - Add type documentation

10. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "refactor: convert Lambda functions to TypeScript

    - Convert photo-management to TypeScript
    - Convert content-management to TypeScript
    - Convert contact-form to TypeScript
    - Add shared type definitions
    - Configure esbuild for bundling
    - Update CI/CD pipeline for TypeScript build

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/typescript-lambdas
    gh pr create --title "refactor: convert Lambda functions to TypeScript" --body "Improves type safety and developer experience"
    ```

11. **Deployment:**
    - Merge PR to main
    - GitHub Actions builds TypeScript automatically
    - Verify all Lambdas deploy successfully
    - Run smoke tests

### Testing Checklist
- [ ] TypeScript compiles without errors
- [ ] All unit tests pass
- [ ] photo-management Lambda works correctly
- [ ] content-management Lambda works correctly
- [ ] contact-form Lambda works correctly
- [ ] Bundle sizes are reasonable
- [ ] No runtime errors in production
- [ ] Type checking passes in CI

---

## 5. Automated Testing

**Status:** TODO
**Priority:** High
**Estimated Effort:** 5-7 days

### Description
Add comprehensive integration and E2E tests. Create npm tasks to run tests locally against prod/staging environments.

### Technical Approach

#### Testing Stack
- **Unit Tests:** Jest (already in use)
- **Integration Tests:** Supertest + Jest
- **E2E Tests:** Playwright
- **API Testing:** Custom test utilities

#### Test Categories

##### Unit Tests (existing, expand coverage)
- Lambda function unit tests
- React component tests
- Utility function tests
- Target: 80%+ code coverage

##### Integration Tests (new)
- API endpoint tests
- DynamoDB operations
- S3 operations
- Authentication flows
- CRUD operations for all resources

##### E2E Tests (new)
- User workflows (photo upload, view gallery, submit form)
- Admin workflows (approve photos, edit content)
- Authentication flows
- Cross-browser testing (Chrome, Firefox, Safari)
- Mobile responsive testing

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/automated-testing
   ```

2. **Setup integration test framework:**
   - Install dependencies:
     ```json
     {
       "supertest": "^6.3.0",
       "dotenv": "^16.0.0"
     }
     ```
   - Create `aws/lambda/tests/integration/` directory
   - Create test utilities for API calls
   - Create `.env.test` for test configuration

3. **Create integration tests:**
   **Files to create:**
   - `aws/lambda/contact-form/integration.test.ts` - Contact form API tests
   - `aws/lambda/photo-management/integration.test.ts` - Photo API tests
   - `aws/lambda/content-management/integration.test.ts` - Content API tests
   - `aws/lambda/tests/utils/api-client.ts` - Reusable API client
   - `aws/lambda/tests/utils/test-data.ts` - Test data generators

4. **Setup E2E test framework:**
   - Install Playwright:
     ```bash
     npm install -D @playwright/test
     npx playwright install
     ```
   - Create `tests/e2e/` directory
   - Configure Playwright (`playwright.config.ts`)

5. **Create E2E tests:**
   **Files to create:**
   - `tests/e2e/photos-public.spec.ts` - Public photo gallery tests
   - `tests/e2e/photos-admin.spec.ts` - Admin photo management tests
   - `tests/e2e/contact-form.spec.ts` - Contact form submission tests
   - `tests/e2e/about-page.spec.ts` - About page tests
   - `tests/e2e/auth.spec.ts` - Authentication flow tests
   - `tests/e2e/utils/test-helpers.ts` - Page objects and helpers

6. **Create test npm scripts:**
   **Update `package.json`:**
   ```json
   {
     "scripts": {
       "test": "jest",
       "test:unit": "jest --coverage",
       "test:integration": "jest --config jest.integration.config.js",
       "test:integration:prod": "TEST_ENV=production npm run test:integration",
       "test:integration:staging": "TEST_ENV=staging npm run test:integration",
       "test:e2e": "playwright test",
       "test:e2e:prod": "BASE_URL=https://eastonboosters.org playwright test",
       "test:e2e:staging": "BASE_URL=https://staging.eastonboosters.org playwright test",
       "test:e2e:headed": "playwright test --headed",
       "test:e2e:debug": "playwright test --debug",
       "test:all": "npm run test:unit && npm run test:integration && npm run test:e2e",
       "test:ci": "npm run test:unit && npm run test:integration"
     }
   }
   ```

7. **Create test configuration files:**
   **Files to create:**
   - `jest.integration.config.js` - Integration test config
   - `playwright.config.ts` - E2E test config
   - `.env.test` - Test environment variables
   - `.env.staging` - Staging environment variables
   - `.env.production` - Production environment variables (API URLs only)

8. **Update CI/CD pipeline:**
   **Modify `.github/workflows/deploy.yml`:**
   ```yaml
   - name: Run Unit Tests
     run: npm run test:unit

   - name: Run Integration Tests
     env:
       TEST_ENV: staging
       AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
       AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
     run: npm run test:integration

   - name: Run E2E Tests
     env:
       BASE_URL: https://staging.eastonboosters.org
     run: npm run test:e2e

   - name: Upload Test Results
     if: always()
     uses: actions/upload-artifact@v3
     with:
       name: test-results
       path: |
         coverage/
         playwright-report/
         test-results/
   ```

9. **Testing:**
   - Run all test suites locally
   - Verify tests pass against staging
   - Verify tests pass against production (read-only tests)
   - Check code coverage reports
   - Verify CI pipeline runs all tests

10. **Documentation:**
    - Create `TESTING.md` guide
    - Document how to run tests locally
    - Document how to write new tests
    - Add troubleshooting section

11. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add comprehensive automated testing

    - Add integration tests for all Lambda functions
    - Add E2E tests with Playwright
    - Create npm scripts for running tests against prod/staging
    - Update CI/CD pipeline to run tests
    - Achieve 80%+ code coverage

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/automated-testing
    gh pr create --title "feat: add comprehensive automated testing" --body "Implements integration and E2E tests with full CI/CD integration"
    ```

12. **Deployment:**
    - Merge PR to main
    - Verify tests run in CI
    - Monitor test results

### Testing Checklist
- [ ] Unit test coverage > 80%
- [ ] Integration tests cover all API endpoints
- [ ] E2E tests cover critical user flows
- [ ] Tests run successfully locally
- [ ] Tests run successfully in CI
- [ ] Can run tests against staging
- [ ] Can run read-only tests against production
- [ ] Test reports generated
- [ ] Test documentation complete

---

## 6. CI/CD Pipeline - Staging Environment

**Status:** TODO
**Priority:** High
**Estimated Effort:** 3-4 days

### Description
Add a staging environment for testing changes before production deployment. Implement branch-based deployment strategy.

### Technical Approach

#### Infrastructure
- Create staging CloudFormation stacks (easton-boosters-staging, easton-boosters-admin-staging)
- Create staging S3 bucket
- Create staging DynamoDB tables
- Use GitHub Pages branch for staging (`staging` branch)

#### Deployment Strategy
- **Main branch:** Deploys to production
- **Staging branch:** Deploys to staging
- **Feature branches:** No auto-deployment (manual deploy option)
- **Pull Requests:** Deploy preview (optional)

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/staging-environment
   ```

2. **Create staging CloudFormation templates:**
   **Files to create:**
   - `aws/staging-template.yaml` - Staging main stack
   - `aws/staging-admin-template.yaml` - Staging admin stack
   - Copy from production templates with staging-specific names

3. **Deploy staging infrastructure:**
   ```bash
   # Deploy staging main stack
   aws cloudformation deploy \
     --template-file aws/staging-template.yaml \
     --stack-name easton-boosters-staging \
     --capabilities CAPABILITY_IAM \
     --parameter-overrides Environment=staging

   # Deploy staging admin stack
   aws cloudformation deploy \
     --template-file aws/staging-admin-template.yaml \
     --stack-name easton-boosters-admin-staging \
     --capabilities CAPABILITY_IAM \
     --parameter-overrides Environment=staging
   ```

4. **Create staging deployment workflow:**
   **Files to create:**
   - `.github/workflows/deploy-staging.yml` - Staging deployment workflow
   - `.github/workflows/deploy-production.yml` - Production deployment workflow (copy from existing)

   **Staging workflow triggers:**
   ```yaml
   on:
     push:
       branches:
         - staging
     workflow_dispatch:
       inputs:
         environment:
           description: 'Environment to deploy to'
           required: true
           type: choice
           options:
             - staging
             - production
   ```

5. **Update environment variables:**
   **Create GitHub environments:**
   - Go to Settings → Environments
   - Create "staging" environment
   - Create "production" environment
   - Add environment-specific secrets

6. **Configure staging domain:**
   - Use GitHub Pages branch: `staging`
   - URL: `https://eastonboosters.org/staging/` or create subdomain

7. **Update frontend build:**
   **Modify `vite.config.ts`:**
   ```typescript
   export default defineConfig({
     base: process.env.VITE_BASE_PATH || '/',
     // ... rest of config
   });
   ```

8. **Create environment-specific configs:**
   **Files to create:**
   - `.env.staging` - Staging environment variables
   - `.env.production` - Production environment variables

9. **Testing:**
   - Deploy to staging
   - Verify staging site loads
   - Verify staging API endpoints work
   - Test data isolation (staging data doesn't affect production)
   - Test deployment rollback

10. **Documentation:**
    - Update `ADMIN_TECHNICAL_DOCUMENTATION.md` with staging info
    - Document deployment process
    - Create runbook for staging deployments

11. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add staging environment and improved CI/CD

    - Create staging CloudFormation stacks
    - Add staging deployment workflow
    - Configure branch-based deployments (main→prod, staging→staging)
    - Add manual deployment trigger
    - Set up environment-specific configurations

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/staging-environment
    gh pr create --title "feat: add staging environment" --body "Implements staging environment for testing before production"
    ```

12. **Deployment:**
    - Merge PR to main
    - Create staging branch: `git checkout -b staging origin/main && git push origin staging`
    - Verify staging deployment runs
    - Test staging environment

### Testing Checklist
- [ ] Staging infrastructure deployed
- [ ] Staging workflow triggers on push to staging branch
- [ ] Production workflow triggers on push to main branch
- [ ] Manual deployments work
- [ ] Staging and production data isolated
- [ ] Environment-specific configs work
- [ ] Can promote staging to production
- [ ] Rollback procedure works

---

## 7. Image Optimization

**Status:** TODO
**Priority:** Medium
**Estimated Effort:** 4-5 days

### Description
Automatic WebP conversion, responsive images, and lazy loading for improved performance.

### Technical Approach

#### Lambda Function for Image Processing
- Create new Lambda: `image-processor`
- Use Sharp library for image manipulation
- Generate multiple sizes: thumbnail (150px), small (640px), medium (1024px), large (1920px)
- Convert to WebP with fallback to original format
- Store processed images in S3 with organized key structure

#### S3 Bucket Structure
```
photos/
  original/
    {photoId}.{ext}
  thumbnail/
    {photoId}.webp
    {photoId}.{ext}
  small/
    {photoId}.webp
    {photoId}.{ext}
  medium/
    {photoId}.webp
    {photoId}.{ext}
  large/
    {photoId}.webp
    {photoId}.{ext}
```

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/image-optimization
   ```

2. **Create image processor Lambda:**
   **Files to create:**
   - `aws/lambda/image-processor/index.ts`
   - `aws/lambda/image-processor/package.json`
   - `aws/lambda/image-processor/tsconfig.json`

   **Dependencies:**
   ```json
   {
     "sharp": "^0.33.0",
     "@aws-sdk/client-s3": "^3.0.0"
   }
   ```

3. **Update CloudFormation:**
   **Modify `aws/admin-template.yaml`:**
   - Add ImageProcessorLambda resource
   - Add S3 trigger for original photo uploads
   - Grant Lambda permissions to read/write S3
   - Increase Lambda timeout to 60s
   - Increase Lambda memory to 1024MB (Sharp needs memory)

4. **Update photo-management Lambda:**
   - Store original in `photos/original/`
   - Trigger image processor after upload
   - Update DynamoDB with all image URLs

5. **Update DynamoDB schema:**
   - Add `thumbnailUrl` field
   - Add `smallUrl` field
   - Add `mediumUrl` field
   - Add `largeUrl` field
   - Add `webpSupported` boolean field

6. **Frontend implementation:**
   **Files to modify:**
   - `src/pages/Photos.tsx`:
     - Implement responsive images with `srcset`
     - Add WebP with fallback using `<picture>` element
     - Add lazy loading with `loading="lazy"`
   - `src/components/admin/AdminPhotos.tsx`:
     - Show all generated sizes
     - Display processing status

   **Example responsive image:**
   ```tsx
   <picture>
     <source
       type="image/webp"
       srcSet={`
         ${photo.thumbnailUrl} 150w,
         ${photo.smallUrl} 640w,
         ${photo.mediumUrl} 1024w,
         ${photo.largeUrl} 1920w
       `}
       sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
     />
     <img
       src={photo.mediumUrl}
       srcSet={`
         ${photo.thumbnailUrl} 150w,
         ${photo.smallUrl} 640w,
         ${photo.mediumUrl} 1024w,
         ${photo.largeUrl} 1920w
       `}
       sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
       alt={photo.fileName}
       loading="lazy"
     />
   </picture>
   ```

7. **Testing:**
   - Unit tests for image processor
   - Test WebP generation
   - Test responsive image sizes
   - Test lazy loading
   - Performance testing (Lighthouse)
   - Test on various devices and browsers

8. **Documentation:**
   - Document image processing pipeline
   - Update admin guide with image optimization info

9. **Create Pull Request:**
   ```bash
   git add .
   git commit -m "feat: add automatic image optimization

   - Create image processor Lambda with Sharp
   - Generate multiple image sizes (thumbnail, small, medium, large)
   - Convert to WebP with fallback
   - Implement responsive images with srcset
   - Add lazy loading
   - Improve page load performance

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>"
   git push origin feature/image-optimization
   gh pr create --title "feat: add automatic image optimization" --body "Implements WebP conversion and responsive images"
   ```

10. **Deployment:**
    - Merge PR to main
    - Deploy via GitHub Actions
    - Verify image processing works
    - Run Lighthouse audit

### Testing Checklist
- [ ] Images convert to WebP
- [ ] Multiple sizes generated
- [ ] Responsive images work on mobile
- [ ] Lazy loading works
- [ ] Fallback to original format works
- [ ] Page load time improved (Lighthouse)
- [ ] Browser compatibility tested
- [ ] S3 storage organized correctly

---

## 8. Progressive Web App

**Status:** TODO
**Priority:** Medium
**Estimated Effort:** 3-4 days

### Description
Add offline support and install capability to create a Progressive Web App.

### Technical Approach

#### Service Worker
- Use Workbox for service worker generation
- Cache static assets (HTML, CSS, JS, images)
- Implement offline fallback page
- Cache API responses with network-first strategy
- Add background sync for form submissions

#### Web App Manifest
- Create manifest.json with app metadata
- Add app icons (multiple sizes)
- Configure display mode and theme colors

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/progressive-web-app
   ```

2. **Install dependencies:**
   ```bash
   npm install -D workbox-cli workbox-webpack-plugin vite-plugin-pwa
   ```

3. **Create app manifest:**
   **Files to create:**
   - `public/manifest.json`:
     ```json
     {
       "name": "Easton Boosters",
       "short_name": "Boosters",
       "description": "Supporting youth athletics in Easton",
       "start_url": "/",
       "display": "standalone",
       "background_color": "#ffffff",
       "theme_color": "#1976d2",
       "icons": [
         {
           "src": "/icons/icon-72x72.png",
           "sizes": "72x72",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-96x96.png",
           "sizes": "96x96",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-128x128.png",
           "sizes": "128x128",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-144x144.png",
           "sizes": "144x144",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-152x152.png",
           "sizes": "152x152",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-192x192.png",
           "sizes": "192x192",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-384x384.png",
           "sizes": "384x384",
           "type": "image/png"
         },
         {
           "src": "/icons/icon-512x512.png",
           "sizes": "512x512",
           "type": "image/png"
         }
       ]
     }
     ```

4. **Generate app icons:**
   - Create source icon (1024x1024)
   - Generate all sizes using imagemagick or online tool
   - Place in `public/icons/`

5. **Configure Vite for PWA:**
   **Modify `vite.config.ts`:**
   ```typescript
   import { VitePWA } from 'vite-plugin-pwa';

   export default defineConfig({
     plugins: [
       react(),
       VitePWA({
         registerType: 'autoUpdate',
         includeAssets: ['favicon.ico', 'robots.txt', 'icons/*.png'],
         manifest: {
           name: 'Easton Boosters',
           short_name: 'Boosters',
           description: 'Supporting youth athletics in Easton',
           theme_color: '#1976d2',
           icons: [
             // ... icon definitions
           ]
         },
         workbox: {
           runtimeCaching: [
             {
               urlPattern: /^https:\/\/eastonboosters\.org\/.*/i,
               handler: 'CacheFirst',
               options: {
                 cacheName: 'static-cache',
                 expiration: {
                   maxEntries: 100,
                   maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
                 }
               }
             },
             {
               urlPattern: /^https:\/\/.*\.execute-api\..*\.amazonaws\.com\/.*/i,
               handler: 'NetworkFirst',
               options: {
                 cacheName: 'api-cache',
                 networkTimeoutSeconds: 10,
                 expiration: {
                   maxEntries: 50,
                   maxAgeSeconds: 60 * 60 // 1 hour
                 }
               }
             }
           ]
         }
       })
     ]
   });
   ```

6. **Create offline fallback page:**
   **Files to create:**
   - `src/pages/Offline.tsx` - Offline fallback UI

7. **Add install prompt:**
   **Files to create:**
   - `src/components/InstallPrompt.tsx` - PWA install prompt component
   - `src/hooks/useInstallPrompt.ts` - Hook for install prompt logic

8. **Update index.html:**
   ```html
   <link rel="manifest" href="/manifest.json">
   <meta name="theme-color" content="#1976d2">
   <meta name="apple-mobile-web-app-capable" content="yes">
   <meta name="apple-mobile-web-app-status-bar-style" content="default">
   <meta name="apple-mobile-web-app-title" content="Easton Boosters">
   <link rel="apple-touch-icon" href="/icons/icon-192x192.png">
   ```

9. **Testing:**
   - Test service worker registration
   - Test offline functionality
   - Test install prompt on mobile
   - Test app install on iOS
   - Test app install on Android
   - Lighthouse PWA audit
   - Test cache updates

10. **Documentation:**
    - Document PWA features
    - Add troubleshooting guide

11. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add Progressive Web App support

    - Add service worker with Workbox
    - Create web app manifest
    - Generate app icons
    - Implement offline support
    - Add install prompt
    - Cache API responses

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/progressive-web-app
    gh pr create --title "feat: add Progressive Web App support" --body "Implements offline support and install capability"
    ```

12. **Deployment:**
    - Merge PR to main
    - Deploy via GitHub Actions
    - Test PWA install on devices
    - Monitor service worker errors

### Testing Checklist
- [ ] Service worker registers successfully
- [ ] App works offline
- [ ] Install prompt appears
- [ ] Can install on iOS (Add to Home Screen)
- [ ] Can install on Android (Install App)
- [ ] Can install on desktop (Chrome/Edge)
- [ ] Cached content loads fast
- [ ] Cache updates on deployment
- [ ] Lighthouse PWA score > 90

---

## 9. Dark Mode

**Status:** TODO
**Priority:** Low
**Estimated Effort:** 2-3 days

### Description
Add dark mode theme toggle with user preference persistence.

### Technical Approach

#### Theme Implementation
- Use Material-UI theme system
- Create light and dark theme definitions
- Store preference in localStorage
- Respect system preference (`prefers-color-scheme`)

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/dark-mode
   ```

2. **Create theme configuration:**
   **Files to create:**
   - `src/theme/lightTheme.ts` - Light theme definition
   - `src/theme/darkTheme.ts` - Dark theme definition
   - `src/theme/ThemeProvider.tsx` - Theme provider with toggle

   **Example theme:**
   ```typescript
   import { createTheme } from '@mui/material/styles';

   export const lightTheme = createTheme({
     palette: {
       mode: 'light',
       primary: {
         main: '#1976d2',
       },
       secondary: {
         main: '#dc004e',
       },
       background: {
         default: '#f5f5f5',
         paper: '#ffffff',
       },
     },
   });

   export const darkTheme = createTheme({
     palette: {
       mode: 'dark',
       primary: {
         main: '#90caf9',
       },
       secondary: {
         main: '#f48fb1',
       },
       background: {
         default: '#121212',
         paper: '#1e1e1e',
       },
     },
   });
   ```

3. **Create theme context:**
   **Files to create:**
   - `src/contexts/ThemeContext.tsx`:
     ```typescript
     import React, { createContext, useState, useEffect, useMemo } from 'react';
     import { ThemeProvider } from '@mui/material/styles';
     import CssBaseline from '@mui/material/CssBaseline';
     import { lightTheme } from '../theme/lightTheme';
     import { darkTheme } from '../theme/darkTheme';

     type ThemeMode = 'light' | 'dark' | 'system';

     interface ThemeContextType {
       mode: ThemeMode;
       toggleTheme: () => void;
       setThemeMode: (mode: ThemeMode) => void;
     }

     export const ThemeContext = createContext<ThemeContextType>({
       mode: 'system',
       toggleTheme: () => {},
       setThemeMode: () => {},
     });

     export const CustomThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
       const [mode, setMode] = useState<ThemeMode>(() => {
         const saved = localStorage.getItem('themeMode');
         return (saved as ThemeMode) || 'system';
       });

       const theme = useMemo(() => {
         if (mode === 'system') {
           const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
           return prefersDark ? darkTheme : lightTheme;
         }
         return mode === 'dark' ? darkTheme : lightTheme;
       }, [mode]);

       useEffect(() => {
         localStorage.setItem('themeMode', mode);
       }, [mode]);

       const toggleTheme = () => {
         setMode(prev => prev === 'dark' ? 'light' : 'dark');
       };

       const setThemeMode = (newMode: ThemeMode) => {
         setMode(newMode);
       };

       return (
         <ThemeContext.Provider value={{ mode, toggleTheme, setThemeMode }}>
           <ThemeProvider theme={theme}>
             <CssBaseline />
             {children}
           </ThemeProvider>
         </ThemeContext.Provider>
       );
     };
     ```

4. **Create theme toggle component:**
   **Files to create:**
   - `src/components/ThemeToggle.tsx`:
     ```typescript
     import React, { useContext } from 'react';
     import { IconButton, Menu, MenuItem } from '@mui/material';
     import { Brightness4, Brightness7, BrightnessAuto } from '@mui/icons-material';
     import { ThemeContext } from '../contexts/ThemeContext';

     export const ThemeToggle: React.FC = () => {
       const { mode, setThemeMode } = useContext(ThemeContext);
       const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

       const handleClick = (event: React.MouseEvent<HTMLElement>) => {
         setAnchorEl(event.currentTarget);
       };

       const handleClose = () => {
         setAnchorEl(null);
       };

       const handleSelect = (newMode: 'light' | 'dark' | 'system') => {
         setThemeMode(newMode);
         handleClose();
       };

       return (
         <>
           <IconButton onClick={handleClick} color="inherit">
             {mode === 'dark' ? <Brightness7 /> : mode === 'light' ? <Brightness4 /> : <BrightnessAuto />}
           </IconButton>
           <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
             <MenuItem onClick={() => handleSelect('light')}>Light</MenuItem>
             <MenuItem onClick={() => handleSelect('dark')}>Dark</MenuItem>
             <MenuItem onClick={() => handleSelect('system')}>System</MenuItem>
           </Menu>
         </>
       );
     };
     ```

5. **Update App.tsx:**
   ```typescript
   import { CustomThemeProvider } from './contexts/ThemeContext';

   function App() {
     return (
       <CustomThemeProvider>
         {/* existing app content */}
       </CustomThemeProvider>
     );
   }
   ```

6. **Add toggle to navigation:**
   **Modify `src/components/Navigation.tsx`:**
   - Import ThemeToggle component
   - Add to app bar/toolbar

7. **Update components for dark mode:**
   - Review all custom colors
   - Ensure proper contrast in both modes
   - Test all components in dark mode
   - Fix any styling issues

8. **Testing:**
   - Test theme toggle
   - Test persistence across sessions
   - Test system preference detection
   - Test all pages in dark mode
   - Check accessibility (contrast ratios)
   - Test on different devices

9. **Documentation:**
   - Document theme system
   - Update user guide

10. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add dark mode support

    - Implement Material-UI dark theme
    - Add theme toggle with light/dark/system options
    - Persist theme preference in localStorage
    - Respect system color scheme preference
    - Ensure all components work in both modes

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/dark-mode
    gh pr create --title "feat: add dark mode support" --body "Implements dark mode with theme toggle"
    ```

11. **Deployment:**
    - Merge PR to main
    - Deploy via GitHub Actions
    - Test on production

### Testing Checklist
- [ ] Theme toggle works
- [ ] Light mode displays correctly
- [ ] Dark mode displays correctly
- [ ] System preference respected
- [ ] Preference persists across sessions
- [ ] All pages work in dark mode
- [ ] Contrast ratios meet WCAG standards
- [ ] No white flashes on load

---

## 10. Accessibility Improvements

**Status:** TODO
**Priority:** High
**Estimated Effort:** 4-6 days

### Description
Achieve WCAG 2.1 AA compliance for accessibility.

### Technical Approach

#### Accessibility Requirements (WCAG 2.1 AA)
1. **Perceivable**
   - Text alternatives for images
   - Captions for videos
   - Sufficient color contrast (4.5:1 for normal text, 3:1 for large text)
   - No information conveyed by color alone

2. **Operable**
   - All functionality available from keyboard
   - Sufficient time to complete tasks
   - No content that causes seizures
   - Clear navigation and page structure

3. **Understandable**
   - Readable text
   - Predictable behavior
   - Input assistance and error prevention

4. **Robust**
   - Compatible with assistive technologies
   - Valid HTML

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/accessibility-improvements
   ```

2. **Install accessibility tools:**
   ```bash
   npm install -D @axe-core/react eslint-plugin-jsx-a11y
   npm install react-focus-lock
   ```

3. **Configure accessibility linting:**
   **Modify `.eslintrc.js`:**
   ```javascript
   module.exports = {
     extends: [
       'plugin:jsx-a11y/recommended'
     ],
     plugins: ['jsx-a11y'],
   };
   ```

4. **Audit current site:**
   - Run Lighthouse accessibility audit
   - Use axe DevTools browser extension
   - Test with screen reader (NVDA/JAWS/VoiceOver)
   - Create list of issues to fix

5. **Fix semantic HTML:**
   - Use proper heading hierarchy (h1 → h2 → h3)
   - Add landmark regions (`<nav>`, `<main>`, `<aside>`, `<footer>`)
   - Use semantic elements (`<button>` not `<div onClick>`)
   - Add `<label>` for all form inputs

6. **Fix keyboard navigation:**
   **Files to update:**
   - Ensure all interactive elements are keyboard accessible
   - Add visible focus indicators
   - Implement skip links
   - Fix tab order
   - Handle focus management in modals/dialogs

7. **Fix color contrast:**
   - Audit all text colors
   - Ensure 4.5:1 contrast for normal text
   - Ensure 3:1 contrast for large text
   - Update theme colors if needed

8. **Add ARIA attributes:**
   - Add `aria-label` for icon buttons
   - Add `aria-describedby` for form fields
   - Add `aria-live` for dynamic content
   - Add `role` attributes where needed
   - Add `aria-expanded` for collapsible sections

9. **Add alt text for images:**
   - Add meaningful alt text to all images
   - Use empty alt (`alt=""`) for decorative images
   - Add captions for complex images

10. **Improve form accessibility:**
    - Add labels for all inputs
    - Add error messages with `aria-describedby`
    - Add required field indicators
    - Add input validation messages
    - Group related inputs with `<fieldset>` and `<legend>`

11. **Create accessibility components:**
    **Files to create:**
    - `src/components/SkipLink.tsx` - Skip to main content
    - `src/components/VisuallyHidden.tsx` - Visually hidden text for screen readers
    - `src/components/FocusTrap.tsx` - Trap focus in modals

12. **Add accessibility tests:**
    **Files to create:**
    - `tests/a11y/accessibility.spec.ts` - Automated accessibility tests
    - Use axe-playwright for automated testing

    ```typescript
    import { test, expect } from '@playwright/test';
    import { injectAxe, checkA11y } from 'axe-playwright';

    test.describe('Accessibility', () => {
      test('Home page should not have accessibility violations', async ({ page }) => {
        await page.goto('/');
        await injectAxe(page);
        await checkA11y(page);
      });

      test('Photos page should not have accessibility violations', async ({ page }) => {
        await page.goto('/#/photos');
        await injectAxe(page);
        await checkA11y(page);
      });

      // Add more pages...
    });
    ```

13. **Testing:**
    - Run Lighthouse accessibility audit (score > 95)
    - Run axe DevTools (0 violations)
    - Test with keyboard only (no mouse)
    - Test with screen reader (NVDA/JAWS/VoiceOver)
    - Test with browser zoom (200%)
    - Test with high contrast mode
    - Run automated accessibility tests

14. **Documentation:**
    - Create `ACCESSIBILITY.md` guide
    - Document accessibility features
    - Add testing procedures

15. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: achieve WCAG 2.1 AA compliance

    - Fix semantic HTML structure
    - Improve keyboard navigation
    - Fix color contrast issues
    - Add ARIA attributes
    - Add alt text for all images
    - Improve form accessibility
    - Add skip links
    - Add automated accessibility tests

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/accessibility-improvements
    gh pr create --title "feat: achieve WCAG 2.1 AA compliance" --body "Implements comprehensive accessibility improvements"
    ```

16. **Deployment:**
    - Merge PR to main
    - Deploy via GitHub Actions
    - Run final accessibility audit

### Testing Checklist
- [ ] Lighthouse accessibility score > 95
- [ ] axe DevTools shows 0 violations
- [ ] All functionality accessible via keyboard
- [ ] Focus indicators visible
- [ ] Screen reader navigation works
- [ ] Color contrast meets WCAG AA
- [ ] All images have alt text
- [ ] Form labels associated correctly
- [ ] Error messages announced to screen readers
- [ ] Heading hierarchy correct
- [ ] Landmark regions defined
- [ ] Skip links work
- [ ] No seizure-inducing content

---

## 11. Mobile App

**Status:** TODO
**Priority:** Low
**Estimated Effort:** 3-4 weeks

### Description
Create React Native iOS and Android apps with feature parity to the web app.

### Technical Approach

#### Tech Stack
- **Framework:** React Native (Expo)
- **Navigation:** React Navigation
- **State Management:** React Context + TanStack Query
- **Authentication:** Google Sign-In (react-native-google-signin)
- **Storage:** AsyncStorage
- **Push Notifications:** Expo Notifications

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/mobile-app
   ```

2. **Initialize Expo project:**
   ```bash
   npx create-expo-app easton-boosters-mobile
   cd easton-boosters-mobile
   ```

3. **Install dependencies:**
   ```bash
   npx expo install @react-navigation/native @react-navigation/bottom-tabs
   npx expo install react-native-screens react-native-safe-area-context
   npx expo install @tanstack/react-query
   npx expo install @react-native-google-signin/google-signin
   npx expo install @react-native-async-storage/async-storage
   npx expo install expo-image-picker expo-image-manipulator
   ```

4. **Project structure:**
   ```
   mobile/
   ├── src/
   │   ├── api/              # API client
   │   ├── components/       # Reusable components
   │   ├── screens/          # App screens
   │   ├── navigation/       # Navigation setup
   │   ├── contexts/         # React contexts
   │   ├── hooks/            # Custom hooks
   │   ├── utils/            # Utilities
   │   └── types/            # TypeScript types
   ├── assets/               # Images, fonts
   ├── app.json              # Expo config
   ├── App.tsx               # Root component
   └── package.json
   ```

5. **Create API client:**
   **Files to create:**
   - `src/api/client.ts` - Axios client with auth interceptor
   - `src/api/photos.ts` - Photo API methods
   - `src/api/content.ts` - Content API methods
   - `src/api/contact.ts` - Contact form API methods

6. **Create screens:**
   **Files to create:**
   - `src/screens/HomeScreen.tsx`
   - `src/screens/PhotosScreen.tsx`
   - `src/screens/AboutScreen.tsx`
   - `src/screens/ContactScreen.tsx`
   - `src/screens/AdminScreen.tsx` (tab navigator)
   - `src/screens/admin/PhotoManagementScreen.tsx`
   - `src/screens/admin/ContentManagementScreen.tsx`
   - `src/screens/admin/SubmissionsScreen.tsx`

7. **Implement authentication:**
   - Set up Google Sign-In
   - Create auth context
   - Implement token storage
   - Add protected routes

8. **Implement photo upload:**
   - Use image picker
   - Compress images
   - Upload with progress
   - Add metadata

9. **Configure app.json:**
   ```json
   {
     "expo": {
       "name": "Easton Boosters",
       "slug": "easton-boosters",
       "version": "1.0.0",
       "orientation": "portrait",
       "icon": "./assets/icon.png",
       "userInterfaceStyle": "automatic",
       "splash": {
         "image": "./assets/splash.png",
         "resizeMode": "contain",
         "backgroundColor": "#1976d2"
       },
       "ios": {
         "supportsTablet": true,
         "bundleIdentifier": "org.eastonboosters.app",
         "buildNumber": "1"
       },
       "android": {
         "adaptiveIcon": {
           "foregroundImage": "./assets/adaptive-icon.png",
           "backgroundColor": "#1976d2"
         },
         "package": "org.eastonboosters.app",
         "versionCode": 1
       },
       "plugins": [
         "@react-native-google-signin/google-signin"
       ]
     }
   }
   ```

10. **Testing:**
    - Test on iOS simulator
    - Test on Android emulator
    - Test on physical devices
    - Test offline mode
    - Test push notifications
    - Test photo upload
    - Test authentication

11. **Build and publish:**
    ```bash
    # iOS
    eas build --platform ios
    eas submit --platform ios

    # Android
    eas build --platform android
    eas submit --platform android
    ```

12. **Documentation:**
    - Create `MOBILE_APP.md` guide
    - Document development setup
    - Document build and publish process

13. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add React Native mobile app

    - Create Expo app for iOS and Android
    - Implement all web features
    - Add Google Sign-In
    - Add photo upload with camera/gallery
    - Add push notifications
    - Implement offline support

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/mobile-app
    gh pr create --title "feat: add React Native mobile app" --body "Implements iOS and Android mobile apps"
    ```

14. **Deployment:**
    - Submit to App Store
    - Submit to Google Play Store
    - Add app store links to website

### Testing Checklist
- [ ] App runs on iOS
- [ ] App runs on Android
- [ ] Authentication works
- [ ] Photo gallery loads
- [ ] Can upload photos
- [ ] Admin features work
- [ ] Contact form works
- [ ] Offline mode works
- [ ] Push notifications work
- [ ] Responsive to different screen sizes

---

## 12. Checkout and Member Management

**Status:** TODO
**Priority:** High
**Estimated Effort:** 7-10 days

### Description
Add checkout system to collect membership payments via Stripe, Venmo, and PayPal. Sync member data to Google Sheets in the eastonboosters.org Google Workspace.

### Technical Approach

#### Payment Integration
- **Stripe:** Primary payment processor (credit/debit cards)
- **Venmo:** Link to Venmo (manual verification)
- **PayPal:** PayPal Checkout integration

#### Data Storage
- **DynamoDB:** Members table for app data
- **Google Sheets:** Sync member data to existing spreadsheet

#### Backend
- Create new Lambda: `member-management`
- Stripe webhook handler
- PayPal webhook handler
- Google Sheets API integration

### Implementation Steps

1. **Create feature branch:**
   ```bash
   git checkout -b feature/checkout-member-management
   ```

2. **Create DynamoDB table:**
   **Modify `aws/admin-template.yaml`:**
   ```yaml
   MembersTable:
     Type: AWS::DynamoDB::Table
     Properties:
       AttributeDefinitions:
         - AttributeName: "id"
           AttributeType: "S"
         - AttributeName: "email"
           AttributeType: "S"
       KeySchema:
         - AttributeName: "id"
           KeyType: "HASH"
       GlobalSecondaryIndexes:
         - IndexName: "email-index"
           KeySchema:
             - AttributeName: "email"
               KeyType: "HASH"
           Projection:
             ProjectionType: "ALL"
       BillingMode: PAY_PER_REQUEST
       SSESpecification:
         SSEEnabled: true
         SSEType: KMS
   ```

3. **Set up Stripe:**
   ```bash
   npm install stripe
   ```
   - Create Stripe account
   - Get API keys (test and live)
   - Store in AWS Secrets Manager
   - Configure webhook endpoint

4. **Set up PayPal:**
   ```bash
   npm install @paypal/checkout-server-sdk
   ```
   - Create PayPal Business account
   - Get API credentials
   - Store in AWS Secrets Manager

5. **Set up Google Sheets API:**
   ```bash
   npm install googleapis
   ```
   - Create service account in Google Cloud
   - Grant access to spreadsheet
   - Store credentials in AWS Secrets Manager

6. **Create member-management Lambda:**
   **Files to create:**
   - `aws/lambda/member-management/index.ts`
   - `aws/lambda/member-management/stripe.ts`
   - `aws/lambda/member-management/paypal.ts`
   - `aws/lambda/member-management/sheets.ts`
   - `aws/lambda/member-management/types.ts`

   **Endpoints:**
   - `POST /admin/members` - Add member (manual entry)
   - `GET /admin/members` - List all members
   - `GET /admin/members/{id}` - Get member details
   - `PUT /admin/members/{id}` - Update member
   - `DELETE /admin/members/{id}` - Delete member
   - `POST /admin/members/export` - Export to Google Sheets
   - `POST /checkout/stripe/create-session` - Create Stripe checkout
   - `POST /checkout/stripe/webhook` - Handle Stripe webhooks
   - `POST /checkout/paypal/create-order` - Create PayPal order
   - `POST /checkout/paypal/webhook` - Handle PayPal webhooks

7. **Implement Stripe checkout:**
   ```typescript
   async function createStripeCheckoutSession(memberData: MemberData) {
     const session = await stripe.checkout.sessions.create({
       payment_method_types: ['card'],
       line_items: [{
         price_data: {
           currency: 'usd',
           product_data: {
             name: 'Easton Boosters Membership',
           },
           unit_amount: 5000, // $50.00
         },
         quantity: 1,
       }],
       mode: 'payment',
       success_url: 'https://eastonboosters.org/#/checkout/success?session_id={CHECKOUT_SESSION_ID}',
       cancel_url: 'https://eastonboosters.org/#/checkout/cancel',
       metadata: {
         fullName: memberData.fullName,
         email: memberData.email,
         phone: memberData.phone,
         address: memberData.address,
       },
     });
     return session;
   }
   ```

8. **Implement webhook handlers:**
   - Handle Stripe `checkout.session.completed`
   - Handle PayPal payment completion
   - Create member record in DynamoDB
   - Sync to Google Sheets

9. **Implement Google Sheets sync:**
   ```typescript
   async function syncToGoogleSheets(member: Member) {
     const auth = new google.auth.GoogleAuth({
       credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS!),
       scopes: ['https://www.googleapis.com/auth/spreadsheets'],
     });

     const sheets = google.sheets({ version: 'v4', auth });

     await sheets.spreadsheets.values.append({
       spreadsheetId: process.env.SPREADSHEET_ID!,
       range: 'Members!A:H',
       valueInputOption: 'USER_ENTERED',
       requestBody: {
         values: [[
           member.fullName,
           member.email,
           member.phone,
           member.address,
           member.paidStatus,
           member.paymentMethod,
           member.createdAt,
           member.id,
         ]],
       },
     });
   }
   ```

10. **Create frontend components:**
    **Files to create:**
    - `src/pages/Checkout.tsx` - Checkout page with payment options
    - `src/pages/CheckoutSuccess.tsx` - Success page
    - `src/pages/CheckoutCancel.tsx` - Cancel page
    - `src/components/admin/MemberManagement.tsx` - Admin member list
    - `src/components/admin/AddMember.tsx` - Manual member entry form
    - `src/components/admin/MemberDetails.tsx` - Member details view
    - `src/components/checkout/StripeCheckout.tsx` - Stripe integration
    - `src/components/checkout/PayPalCheckout.tsx` - PayPal integration
    - `src/components/checkout/VenmoInstructions.tsx` - Venmo instructions

11. **Add checkout page UI:**
    ```tsx
    const Checkout: React.FC = () => {
      const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        address: '',
      });
      const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'paypal' | 'venmo'>('stripe');

      return (
        <Container>
          <Typography variant="h4">Become a Member</Typography>

          {/* Member Information Form */}
          <TextField label="Full Name" value={formData.fullName} onChange={...} />
          <TextField label="Email" type="email" value={formData.email} onChange={...} />
          <TextField label="Phone" value={formData.phone} onChange={...} />
          <TextField label="Address" multiline value={formData.address} onChange={...} />

          {/* Payment Method Selection */}
          <FormControl>
            <FormLabel>Payment Method</FormLabel>
            <RadioGroup value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <FormControlLabel value="stripe" control={<Radio />} label="Credit/Debit Card" />
              <FormControlLabel value="paypal" control={<Radio />} label="PayPal" />
              <FormControlLabel value="venmo" control={<Radio />} label="Venmo" />
            </RadioGroup>
          </FormControl>

          {/* Payment Component */}
          {paymentMethod === 'stripe' && <StripeCheckout memberData={formData} />}
          {paymentMethod === 'paypal' && <PayPalCheckout memberData={formData} />}
          {paymentMethod === 'venmo' && <VenmoInstructions />}
        </Container>
      );
    };
    ```

12. **Add admin member management:**
    - List all members with search/filter
    - Add member manually (already paid)
    - View member details
    - Edit member information
    - Export to Google Sheets (manual sync)
    - View payment history

13. **Testing:**
    - Test Stripe checkout flow
    - Test PayPal checkout flow
    - Test webhook handlers
    - Test manual member entry
    - Test Google Sheets sync
    - Test form validation
    - Test duplicate prevention
    - Test with Stripe test mode

14. **Security:**
    - Validate all inputs
    - Sanitize data before storing
    - Use HTTPS only
    - Implement rate limiting
    - Log all transactions
    - PCI compliance (Stripe handles this)

15. **Documentation:**
    - Update admin guide with member management
    - Document payment processing
    - Create troubleshooting guide

16. **Create Pull Request:**
    ```bash
    git add .
    git commit -m "feat: add checkout and member management

    - Integrate Stripe for card payments
    - Integrate PayPal for PayPal payments
    - Add Venmo instructions
    - Create member management admin UI
    - Sync members to Google Sheets
    - Add manual member entry option
    - Store member data in DynamoDB

    🤖 Generated with [Claude Code](https://claude.com/claude-code)

    Co-Authored-By: Claude <noreply@anthropic.com>"
    git push origin feature/checkout-member-management
    gh pr create --title "feat: add checkout and member management" --body "Implements payment processing and member tracking"
    ```

17. **Deployment:**
    - Deploy to staging first
    - Test with Stripe test mode
    - Configure production Stripe/PayPal keys
    - Deploy to production
    - Monitor transactions

### Testing Checklist
- [ ] Stripe checkout works
- [ ] PayPal checkout works
- [ ] Venmo instructions clear
- [ ] Webhooks process correctly
- [ ] Member data saves to DynamoDB
- [ ] Data syncs to Google Sheets
- [ ] Can add member manually
- [ ] Can mark member as already paid
- [ ] Form validation works
- [ ] Duplicate email detection works
- [ ] Admin can view all members
- [ ] Admin can edit members
- [ ] Payment confirmation emails sent

---

## General Development Practices

All features should follow these standards:

### Version Control
- Create feature branch from `main`
- Use conventional commit messages
- Create detailed pull requests
- Require code review before merge
- Delete branch after merge

### Testing Requirements
- Unit tests for all functions
- Integration tests for API endpoints
- E2E tests for user workflows
- Minimum 80% code coverage
- All tests pass in CI

### Documentation
- Update technical documentation
- Update user guides
- Add inline code comments
- Document API endpoints
- Add troubleshooting sections

### Deployment
- Deploy to staging first
- Run full test suite
- Manual QA on staging
- Deploy to production via main branch
- Monitor CloudWatch logs
- Monitor error rates

### Rollback Procedure
If issues arise in production:
1. Identify the problematic commit
2. Revert the commit: `git revert <commit-hash>`
3. Push to main: `git push origin main`
4. GitHub Actions deploys automatically
5. Or manually deploy previous version of Lambda code

---

## Priority Order (Recommended)

Based on business value and dependencies:

1. **Automated Testing** (#5) - Foundation for all future work
2. **CI/CD Pipeline - Staging** (#6) - Safe deployment process
3. **Checkout and Member Management** (#12) - Revenue generation
4. **Photo Categories/Albums** (#1) - Improve photo organization
5. **Photo Approval Workflow** (#3) - Enable community contributions
6. **Image Metadata** (#2) - Enhance photo value
7. **TypeScript Lambdas** (#4) - Improve maintainability
8. **Image Optimization** (#7) - Performance improvement
9. **Accessibility Improvements** (#10) - Legal requirement
10. **Progressive Web App** (#8) - Better user experience
11. **Dark Mode** (#9) - Nice to have
12. **Mobile App** (#11) - Long-term expansion

---

## Notes

- This roadmap is a living document and should be updated as features are completed or priorities change
- Each feature implementation should take the current codebase state into account
- Always check existing documentation before starting a feature
- Coordinate with stakeholders before starting work on payment-related features
- Budget 20% extra time for unexpected issues and bug fixes

---

**Last Updated:** 2025-10-12
**Document Version:** 1.0
