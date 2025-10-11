# Admin Dashboard Setup Guide

This guide walks through setting up the admin dashboard with Google Workspace authentication.

## Architecture

The admin dashboard uses:
- **Frontend:** React with `@react-oauth/google` for Google Sign-In
- **Backend:** AWS Lambda function that verifies Google ID tokens
- **Authentication:** Google OAuth 2.0 restricted to `eastonboosters.org` domain
- **API Gateway:** REST API endpoint `/admin/submissions`
- **Database:** DynamoDB scan for retrieving submissions

## Security Features

1. **Domain Restriction:** Only `@eastonboosters.org` Google Workspace accounts can access
2. **Email Verification:** Requires verified Google email addresses
3. **Token Verification:** Backend verifies Google ID tokens on every request
4. **CORS:** Restricted to `https://eastonboosters.org`
5. **No Password Storage:** Uses Google's OAuth infrastructure

## Google Cloud Setup

### 1. OAuth Consent Screen (Internal App)
- App Type: **Internal** (workspace users only)
- App Name: Easton Boosters Admin
- Authorized Domain: eastonboosters.org
- Scopes: openid, email, profile

### 2. OAuth 2.0 Credentials
- Type: Web Application
- Name: Easton Boosters Admin Dashboard
- Authorized JavaScript Origins:
  - `https://eastonboosters.org`
  - `http://localhost:5173`
- Authorized Redirect URIs:
  - `https://eastonboosters.org`
  - `http://localhost:5173`

### 3. Required APIs
- Google+ API
- Google OAuth2 API

## AWS Infrastructure

### Lambda Function: AdminApiLambda
- **Runtime:** Node.js 22.x
- **Handler:** index.handler
- **Permissions:**
  - DynamoDB:Scan on ContactFormTable
  - CloudWatch Logs
- **Environment Variables:**
  - `TABLE_NAME`: DynamoDB table name
  - `GOOGLE_CLIENT_ID`: OAuth client ID from Google Cloud

### API Gateway Endpoint
- **Path:** `/admin/submissions`
- **Method:** GET
- **Authentication:** Custom (Google OAuth token in header)
- **CORS:** Enabled for eastonboosters.org

### Request Format
```
GET /admin/submissions
Authorization: Bearer <google-id-token>

Query Parameters:
- limit: Number of items to return (default: 50, max: 100)
- lastKey: Pagination cursor (URL-encoded JSON)
```

### Response Format
```json
{
  "submissions": [
    {
      "id": "2025-10-11T12:00:00.000Z",
      "name": "John Doe",
      "email": "john@example.com",
      "message": "Contact message",
      "createdAt": "2025-10-11T12:00:00.000Z",
      "expiresAt": 1234567890
    }
  ],
  "count": 1,
  "lastEvaluatedKey": "eyJpZCI6IjEyMyJ9",
  "user": {
    "email": "admin@eastonboosters.org",
    "name": "Admin User",
    "picture": "https://...",
    "sub": "123456"
  }
}
```

## Frontend Integration

### Installation
```bash
npm install @react-oauth/google
```

### Usage
```tsx
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

<GoogleOAuthProvider clientId="YOUR_CLIENT_ID">
  <GoogleLogin
    onSuccess={(credentialResponse) => {
      const idToken = credentialResponse.credential;
      // Use idToken to make authenticated API calls
    }}
    onError={() => {
      console.log('Login Failed');
    }}
  />
</GoogleOAuthProvider>
```

### Making Authenticated Requests
```tsx
const response = await fetch(
  'https://api-gateway-url/prod/admin/submissions',
  {
    headers: {
      'Authorization': `Bearer ${idToken}`,
    },
  }
);
```

## Deployment Steps

1. **Complete Google Cloud setup** (get Client ID)
2. **Update CloudFormation template** with admin API resources
3. **Deploy CloudFormation stack**
4. **Update frontend** with Google OAuth provider
5. **Set GOOGLE_CLIENT_ID** environment variable in Lambda
6. **Test authentication** with workspace account

## Testing

### Lambda Tests
```bash
cd aws/lambda/admin-api
npm install
npm test
```

### Manual Testing
1. Sign in with `@eastonboosters.org` account
2. Verify token is sent in Authorization header
3. Check submissions are returned
4. Test with non-workspace account (should fail)

## Troubleshooting

### "Access denied. Only eastonboosters.org accounts are allowed"
- Ensure OAuth consent screen is set to "Internal"
- Verify user is signing in with workspace account

### "Invalid token"
- Check GOOGLE_CLIENT_ID matches OAuth credentials
- Ensure token hasn't expired (1 hour lifetime)
- Verify token is sent as `Bearer <token>`

### "Email not verified"
- User must have verified their Google Workspace email

### CORS Errors
- Check authorized origins in Google Cloud Console
- Verify CORS headers in Lambda response
- Ensure requests are from https://eastonboosters.org

## Security Considerations

1. **Never commit OAuth secrets** to version control
2. **Use HTTPS only** in production
3. **Rotate credentials** if compromised
4. **Monitor CloudWatch logs** for unauthorized access attempts
5. **Set CloudWatch alarms** for admin API errors
6. **Audit log reviews** - check who accessed submissions

## Cost Estimate

- **Lambda:** ~$0.20 per 1M requests
- **API Gateway:** ~$3.50 per 1M requests
- **DynamoDB Scan:** Included in table provisioning

**Expected cost for admin usage:** < $0.50/month (assuming 1-2 admins checking submissions occasionally)
