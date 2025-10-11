# Easton Boosters Website - Admin Technical Documentation

## Architecture Overview

The admin functionality is built as a separate, secure layer on top of the existing Easton Boosters website. It uses OAuth 2.0 authentication, serverless AWS infrastructure, and modern React components.

### Key Components

1. **Frontend**: React + TypeScript + Material-UI
2. **Authentication**: Google OAuth 2.0 (domain-restricted to eastonboosters.org)
3. **Backend**: AWS Lambda functions (Node.js 22.x)
4. **Storage**: Amazon S3 (photos) + DynamoDB (metadata and content)
5. **CDN**: CloudFront (photo delivery)
6. **API**: Amazon API Gateway (REST API)
7. **Infrastructure**: AWS CloudFormation (Infrastructure as Code)

## Infrastructure

### AWS Resources

#### Main Stack (`easton-boosters-v3`)
- API Gateway (shared with admin endpoints)
- Lambda: Contact Form Handler
- DynamoDB: Contact Form Submissions
- CloudWatch Alarms and Monitoring

#### Admin Stack (`easton-boosters-admin`)
- S3 Bucket: Photo Storage
- CloudFront Distribution: Photo CDN
- DynamoDB Tables:
  - Photos Metadata
  - About Page Content
- Lambda Functions:
  - Photo Management
  - Content Management
- API Gateway Resources (photo and content endpoints)

### CloudFormation Templates

#### `/aws/template.yaml` (Main Stack)
Contains the original contact form infrastructure plus OAuth-protected admin submission endpoint.

#### `/aws/admin-template.yaml` (Admin Stack)
Separate stack for admin features to allow independent deployment and updates without affecting the main site.

**Why Separate?**
- Isolated deployments
- Independent scaling
- Easier rollback if issues occur
- Clear separation of concerns

## Authentication Flow

### Google OAuth 2.0 Implementation

```
1. User visits /admin
2. Frontend displays "Sign in with Google" button (@react-oauth/google)
3. User clicks and selects @eastonboosters.org account
4. Google returns JWT token (id_token)
5. Frontend stores token and includes in Authorization header
6. Lambda verifies token on each request:
   - Validates signature with Google
   - Checks hd (hosted domain) claim = "eastonboosters.org"
   - Extracts email from token
7. If valid, Lambda processes request
8. If invalid, Lambda returns 403 Forbidden
```

### Security Features

- **Domain Restriction**: Only `eastonboosters.org` accounts can authenticate
- **Token Verification**: Every API call validates the Google JWT token
- **No Backend Sessions**: Stateless authentication
- **HTTPS Only**: All communication encrypted
- **CORS Restrictions**: API only accepts requests from eastonboosters.org
- **Presigned URLs**: Direct S3 uploads with time-limited, purpose-specific URLs (5 min expiry)

## API Endpoints

### Base URL
Production: `https://[api-id].execute-api.us-east-2.amazonaws.com/prod`

### Contact Form Endpoints

**POST /contact**
- Public endpoint
- Accepts contact form submissions
- Protected by rate limiting (10 req/sec, 100 burst)

**GET /admin/submissions**
- Protected by OAuth
- Returns all contact submissions
- Requires Authorization header with Google ID token

### Photo Management Endpoints

**POST /admin/photos/upload**
- Protected by OAuth
- Generates presigned S3 URL for photo upload
- Request body: `{ fileName: string, contentType: string }`
- Response: `{ uploadUrl: string, photoId: string }`

**POST /admin/photos/confirm**
- Protected by OAuth
- Confirms successful upload and saves metadata
- Request body: `{ photoId: string, fileName: string, fileSize: number, contentType: string }`

**GET /admin/photos**
- Public endpoint (used by public gallery page)
- Returns list of all photos with CloudFront URLs
- Response: `{ photos: Photo[] }`

**DELETE /admin/photos/{photoId}**
- Protected by OAuth
- Deletes photo from S3 and metadata from DynamoDB
- Path parameter: photoId

### Content Management Endpoints

**GET /content/about**
- Public endpoint
- Returns About page content (mission statement and board members)
- Response: `{ missionStatement: string, boardMembers: BoardMember[] }`

**PUT /admin/content/about**
- Protected by OAuth
- Updates About page content
- Request body: `{ missionStatement: string, boardMembers: BoardMember[] }`
- Includes audit trail (updatedBy, updatedAt)

## Lambda Functions

### Photo Management Lambda

**File**: `/aws/lambda/photo-management/index.js`

**Environment Variables**:
- `PHOTOS_TABLE`: DynamoDB table name for photo metadata
- `PHOTOS_BUCKET`: S3 bucket name for photo storage
- `CLOUDFRONT_DOMAIN`: CloudFront distribution domain
- `GOOGLE_CLIENT_ID`: Google OAuth client ID

**IAM Permissions**:
- DynamoDB: PutItem, Scan, DeleteItem (on PhotosTable)
- S3: PutObject, DeleteObject, GetObject (on PhotosBucket)

**Dependencies**:
- `@aws-sdk/client-dynamodb`
- `@aws-sdk/lib-dynamodb`
- `@aws-sdk/client-s3`
- `@aws-sdk/s3-request-presigner`
- `google-auth-library`

**Key Functions**:
- `verifyGoogleToken()`: Validates OAuth token
- `generateUploadUrl()`: Creates presigned S3 URL
- `savePhotoMetadata()`: Stores photo info in DynamoDB
- `listPhotos()`: Returns all photos
- `deletePhoto()`: Removes photo from S3 and DynamoDB

### Content Management Lambda

**File**: `/aws/lambda/content-management/index.js`

**Environment Variables**:
- `CONTENT_TABLE`: DynamoDB table name for content
- `GOOGLE_CLIENT_ID`: Google OAuth client ID

**IAM Permissions**:
- DynamoDB: GetItem, PutItem (on AboutContentTable)

**Dependencies**:
- `@aws-sdk/client-dynamodb`
- `@aws-sdk/lib-dynamodb`
- `google-auth-library`

**Key Functions**:
- `getAboutContent()`: Retrieves content with default fallback
- `updateAboutContent()`: Updates content with audit trail
- `verifyGoogleToken()`: Validates OAuth token

**Default Content Structure**:
```javascript
{
  missionStatement: string,
  boardMembers: [
    {
      name: string,
      role: string,
      bio: string
    }
  ],
  updatedAt: string,      // ISO timestamp
  updatedBy: string       // Email from OAuth token
}
```

## Frontend Components

### Admin Dashboard

**File**: `/src/pages/Admin.tsx`

**Features**:
- Google OAuth integration via `@react-oauth/google`
- Three-tab interface (Submissions, Photos, About)
- State management for auth token and user info
- Google Sheets API integration for export

**Key State**:
- `idToken`: Google JWT token
- `userInfo`: User's name, email, and profile picture
- `gapiReady`: Google Sheets API ready status

### AdminSubmissions Component

**File**: `/src/components/admin/AdminSubmissions.tsx`

**Features**:
- Table view of contact submissions
- Search/filter functionality
- Export to CSV
- Export to Google Sheets with formatting
- Refresh button

**Props**:
- `idToken`: OAuth token for API calls
- `gapiReady`: Whether Google Sheets API is loaded

### AdminPhotos Component

**File**: `/src/components/admin/AdminPhotos.tsx`

**Features**:
- File upload with drag-and-drop
- Client-side image resizing (using HTML Canvas API)
- Grid view of uploaded photos
- Photo preview modal
- Delete functionality
- Upload progress indicator

**Image Processing**:
1. User selects image
2. Client-side validation (size, type)
3. Resize to max 1920x1080 (maintains aspect ratio)
4. Request presigned URL from Lambda
5. Direct upload to S3 via presigned URL
6. Confirm upload with Lambda (saves metadata)

**Props**:
- `idToken`: OAuth token for API calls

### AdminAbout Component

**File**: `/src/components/admin/AdminAbout.tsx`

**Features**:
- Mission statement editor (multiline text field)
- Board members CRUD interface
- Add/Edit/Delete board member modal
- Unsaved changes warning
- Success/error notifications

**Props**:
- `idToken`: OAuth token for API calls

### Public Pages

#### Photos Page

**File**: `/src/pages/Photos.tsx`

**Changes from Original**:
- Removed placeholder images
- Fetches photos from `/admin/photos` endpoint
- Displays in masonry grid layout
- Click to open lightbox with full-size image
- Keyboard navigation (arrow keys, ESC)
- Loading and error states

#### About Page

**File**: `/src/pages/About.tsx`

**Changes from Original**:
- Removed hardcoded content
- Fetches content from `/content/about` endpoint
- Falls back to default content on error
- Same visual layout as before
- Loading state while fetching

## Photo Upload Flow

### Two-Phase Upload Process

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Browser   │         │   Lambda    │         │     S3      │
└──────┬──────┘         └──────┬──────┘         └──────┬──────┘
       │                       │                        │
       │  1. Request Upload    │                        │
       ├──────────────────────>│                        │
       │  { fileName, type }   │                        │
       │                       │                        │
       │  2. Presigned URL     │                        │
       │<──────────────────────┤                        │
       │  { uploadUrl, id }    │                        │
       │                       │                        │
       │  3. Direct Upload     │                        │
       ├───────────────────────┴───────────────────────>│
       │  PUT uploadUrl        │                        │
       │  [image data]         │                        │
       │                       │                        │
       │  4. Upload Complete   │                        │
       │<──────────────────────┴────────────────────────┤
       │                       │                        │
       │  5. Confirm Upload    │                        │
       ├──────────────────────>│                        │
       │  { id, metadata }     │                        │
       │                       │                        │
       │  6. Save Metadata     │                        │
       │<──────────────────────┤                        │
       │  { success: true }    │                        │
       │                       │                        │
```

### Why This Approach?

**Benefits**:
- Uploads don't pass through Lambda (saves cost and time)
- Presigned URLs are temporary and purpose-specific (secure)
- Client can upload directly to S3 (faster)
- Lambda only handles authorization and metadata
- No need to increase Lambda timeout or memory for large files

**Security**:
- Presigned URLs expire in 5 minutes
- Only authorized users can request URLs
- URLs are single-use and specific to one file
- S3 bucket is not publicly accessible
- Photos served through CloudFront (not direct S3)

## Data Models

### Photo Metadata (DynamoDB)

```typescript
interface PhotoMetadata {
  id: string;              // UUID
  fileName: string;        // Original filename
  uploadedAt: string;      // ISO timestamp
  uploadedBy: string;      // Email from OAuth
  fileSize: number;        // Bytes
  contentType: string;     // MIME type
  s3Key: string;          // S3 object key
}
```

### About Content (DynamoDB)

```typescript
interface AboutContent {
  id: string;              // Always "current"
  missionStatement: string;
  boardMembers: BoardMember[];
  updatedAt?: string;      // ISO timestamp
  updatedBy?: string;      // Email from OAuth
}

interface BoardMember {
  name: string;
  role: string;
  bio: string;
}
```

### Contact Submission (DynamoDB)

```typescript
interface ContactSubmission {
  id: string;              // UUID
  name: string;
  email: string;
  message: string;
  createdAt: string;       // ISO timestamp
  expiresAt: number;       // Unix timestamp (TTL)
}
```

## Deployment

### Automated Deployment (Recommended)

The site uses GitHub Actions for continuous deployment:

1. Push changes to `main` branch
2. GitHub Actions workflow triggers
3. Runs tests (Lambda unit tests)
4. Builds React app
5. Deploys to GitHub Pages (www branch)
6. Updates AWS resources via CloudFormation
7. Forces new API Gateway deployment

**Workflow File**: `.github/workflows/deploy.yml`

### Manual Deployment

#### Frontend

```bash
# Build the React app
npm run build

# Deploy to GitHub Pages (manual)
# Copy dist/ contents to www branch
git checkout www
cp -r dist/* .
git add .
git commit -m "Deploy"
git push origin www
```

#### Lambda Functions

```bash
# Photo Management Lambda
cd aws/lambda/photo-management
npm install
zip -r ../../../photo-management.zip index.js node_modules/
aws s3 cp ../../../photo-management.zip s3://eastonboosters-website/

# Content Management Lambda
cd ../content-management
npm install
zip -r ../../../content-management.zip index.js node_modules/
aws s3 cp ../../../content-management.zip s3://eastonboosters-website/
```

#### CloudFormation Stacks

```bash
# Deploy main stack (v3)
aws cloudformation deploy \
  --template-file aws/template.yaml \
  --stack-name easton-boosters-v3 \
  --capabilities CAPABILITY_IAM

# Deploy admin stack
aws cloudformation deploy \
  --template-file aws/admin-template.yaml \
  --stack-name easton-boosters-admin \
  --capabilities CAPABILITY_IAM
```

## Testing

### Local Development

```bash
# Start development server
npm run dev

# Runs on http://localhost:5173
```

**Note**: Admin features require OAuth, which may not work fully in local development. You can:
1. Temporarily disable OAuth checks in Lambda for local testing
2. Use production API endpoints from localhost (add localhost to CORS)
3. Use mock auth tokens for frontend testing

### Lambda Unit Tests

```bash
cd aws/lambda/contact-form
npm test
```

### Integration Testing

Currently manual. Future improvements could include:
- Automated API endpoint tests
- Photo upload/delete flow tests
- Content update tests
- End-to-end tests with Playwright

## Monitoring and Observability

### CloudWatch Logs

Lambda logs are automatically sent to CloudWatch:
- `/aws/lambda/photo-management`
- `/aws/lambda/content-management`
- `/aws/lambda/contact-form`
- `/aws/lambda/admin-api`

### CloudWatch Alarms

Main stack includes alarms for:
- API Gateway 5xx errors
- API Gateway 4xx errors (high rate)
- Lambda errors
- Lambda throttling

### Cost Monitoring

Track costs in AWS Cost Explorer:
- Lambda invocations and duration
- S3 storage and requests
- CloudFront data transfer
- DynamoDB read/write units
- API Gateway requests

**Expected Costs** (low traffic):
- Lambda: ~$0-5/month
- S3: ~$1-5/month
- CloudFront: ~$1-10/month
- DynamoDB: Free tier or ~$0-2/month
- API Gateway: Free tier or ~$0-5/month

## Security Considerations

### Implemented Security Measures

1. **Authentication**:
   - OAuth 2.0 with domain restriction
   - Token verification on every request
   - No password storage

2. **Authorization**:
   - Domain-based access control (eastonboosters.org only)
   - Separate public and admin endpoints

3. **Data Protection**:
   - HTTPS everywhere
   - DynamoDB encryption at rest (KMS)
   - S3 bucket not publicly accessible
   - Presigned URLs with short expiration

4. **API Security**:
   - Rate limiting (10 req/sec, 100 burst)
   - CORS restrictions
   - Input validation
   - SQL injection prevention (DynamoDB - NoSQL)

5. **Infrastructure**:
   - IAM roles with least privilege
   - CloudFormation for reproducible infrastructure
   - Separate AWS accounts (dev vs prod) - recommended

### Potential Improvements

1. **Add Request Signing**: Sign API requests in addition to OAuth token
2. **Implement CSP Headers**: Content Security Policy for frontend
3. **Add Audit Logging**: Track all admin actions
4. **Enable WAF**: AWS Web Application Firewall for API Gateway
5. **Add MFA Requirement**: Require two-factor auth for admin users
6. **Implement Backup**: Automated DynamoDB backups
7. **Add Versioning**: Track content version history

## Troubleshooting

### Common Issues

#### Lambda Function Not Updating

**Problem**: Changes to Lambda code don't appear in production

**Solution**:
1. Verify Lambda code was uploaded to S3
2. Check S3 bucket and key in CloudFormation template
3. Update Lambda function: `aws lambda update-function-code --function-name [name] --s3-bucket eastonboosters-website --s3-key [zip-file]`
4. Force CloudFormation update

#### API Gateway CORS Errors

**Problem**: Browser shows CORS error when calling API

**Solution**:
1. Check API Gateway OPTIONS methods are configured
2. Verify Access-Control-Allow-Origin header matches site origin
3. Ensure preflight requests (OPTIONS) return 200
4. Check that Lambda returns proper CORS headers

#### Photos Not Displaying

**Problem**: Photos upload successfully but don't show on website

**Solution**:
1. Check CloudFront distribution is enabled
2. Verify CloudFront has permission to read from S3
3. Check S3 bucket policy allows CloudFront access
4. Try direct S3 URL (if works, CloudFront issue; if not, S3 issue)
5. Check photo metadata in DynamoDB has correct CloudFront URL

#### OAuth Login Fails

**Problem**: Can't sign in, "Access denied" error

**Solution**:
1. Verify Google OAuth client ID is correct in code
2. Check authorized JavaScript origins in Google Console
3. Ensure user is using @eastonboosters.org account
4. Check Lambda is verifying the correct domain (hd claim)
5. Verify GOOGLE_CLIENT_ID environment variable in Lambda

### Debugging Tips

#### View Lambda Logs

```bash
# Tail logs in real-time
aws logs tail /aws/lambda/photo-management --follow

# View recent logs
aws logs tail /aws/lambda/photo-management --since 1h
```

#### Test API Endpoints

```bash
# Test public endpoint
curl https://[api-id].execute-api.us-east-2.amazonaws.com/prod/content/about

# Test with OAuth (get token from browser console)
curl -H "Authorization: Bearer [token]" \
  https://[api-id].execute-api.us-east-2.amazonaws.com/prod/admin/photos
```

#### Check DynamoDB Items

```bash
# Scan photos table
aws dynamodb scan --table-name [PhotosTableName]

# Get specific item
aws dynamodb get-item \
  --table-name [PhotosTableName] \
  --key '{"id":{"S":"[photo-id]"}}'
```

## Future Enhancements

### Potential Features

1. **Photo Categories/Albums**: Organize photos by sport, season, or event
2. **Image Metadata**: Capture date, location, photographer, caption
3. **Bulk Upload**: Upload multiple photos at once
4. **Photo Approval Workflow**: Submit → Review → Approve → Publish
5. **Content Scheduling**: Schedule content changes for future dates
6. **Analytics Dashboard**: View site traffic, popular photos, form submissions over time
7. **Email Notifications**: Notify board members of new contact submissions
8. **Event Calendar**: Manage and display upcoming events
9. **News/Blog**: Post updates and news articles
10. **Member Directory**: Manage member information (with privacy controls)

### Technical Improvements

1. **CDK Instead of CloudFormation**: Use AWS CDK for better infrastructure code
2. **TypeScript Lambdas**: Convert JavaScript Lambdas to TypeScript
3. **Automated Testing**: Add integration and e2e tests
4. **CI/CD Pipeline**: Add staging environment
5. **Image Optimization**: Automatic WebP conversion, responsive images
6. **Search Functionality**: Full-text search for photos and content
7. **Progressive Web App**: Add offline support and install capability
8. **Dark Mode**: Add theme toggle
9. **Accessibility Improvements**: WCAG 2.1 AA compliance
10. **Performance Monitoring**: Add Sentry or similar for error tracking

## Resources

### Documentation Links

- [React](https://react.dev/)
- [Material-UI](https://mui.com/)
- [AWS Lambda](https://docs.aws.amazon.com/lambda/)
- [AWS S3](https://docs.aws.amazon.com/s3/)
- [AWS DynamoDB](https://docs.aws.amazon.com/dynamodb/)
- [AWS CloudFormation](https://docs.aws.amazon.com/cloudformation/)
- [AWS API Gateway](https://docs.aws.amazon.com/apigateway/)
- [Google OAuth 2.0](https://developers.google.com/identity/protocols/oauth2)

### Support

- **Repository**: https://github.com/EastonBoosters/website
- **Issues**: https://github.com/EastonBoosters/website/issues
- **AWS Console**: https://console.aws.amazon.com/
- **Google Cloud Console**: https://console.cloud.google.com/

---

**Document Version**: 1.0
**Last Updated**: October 2025
**Author**: Claude Code
