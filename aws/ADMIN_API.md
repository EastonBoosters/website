# Admin API Implementation Guide

This document explains how to implement a secure backend API for the admin dashboard to view and export contact form submissions.

## Overview

The admin dashboard (`/admin`) provides a web interface to:
- View all contact form submissions
- Search and filter submissions
- Export submissions to CSV
- Mark submissions as read/unread

Currently, the frontend is implemented but requires a secure backend API to query DynamoDB.

## Security Considerations

**CRITICAL**: The admin API must be properly secured because it exposes sensitive user data (PII).

### Required Security Measures

1. **Authentication**: Use AWS Cognito or API Gateway API Keys
2. **Authorization**: Verify admin role/permissions
3. **HTTPS Only**: No unencrypted connections
4. **Rate Limiting**: Prevent brute force attacks
5. **Audit Logging**: Log all admin access
6. **IP Whitelist** (optional): Restrict to known IPs

## Implementation Options

### Option 1: Lambda + API Gateway with Cognito (Recommended)

This is the most secure option using AWS managed services.

#### Step 1: Create Lambda Function

Create `aws/lambda/admin-api/index.js`:

```javascript
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, ScanCommand } = require("@aws-sdk/lib-dynamodb");

exports.handler = async (event) => {
  const { TABLE_NAME } = process.env;

  // CORS headers
  const headers = {
    "Access-Control-Allow-Origin": "https://eastonboosters.org",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
  };

  // Handle OPTIONS request for CORS
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  // Verify authentication
  // The authorizer (Cognito) already validated the token
  // Additional role checks can be done here

  try {
    const dynamoClient = new DynamoDBClient({});
    const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);

    // Scan all submissions (for production, implement pagination)
    const result = await dynamoDb.send(new ScanCommand({
      TableName: TABLE_NAME,
      // Optional: Add FilterExpression to exclude expired items
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        items: result.Items || [],
        count: result.Count,
      }),
    };
  } catch (error) {
    console.error("Error querying submissions:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
```

#### Step 2: Add to CloudFormation Template

Add to `aws/template.yaml`:

```yaml
  # Admin API Lambda Function
  AdminApiLambda:
    Type: AWS::Lambda::Function
    Properties:
      FunctionName: AdminApiLambda
      Handler: index.handler
      Role: !GetAtt AdminApiLambdaRole.Arn
      Code:
        S3Bucket: eastonboosters-website
        S3Key: admin-api.zip
      Runtime: nodejs22.x
      Timeout: 10
      Environment:
        Variables:
          TABLE_NAME: !Ref ContactFormTable

  # IAM Role for Admin API Lambda
  AdminApiLambdaRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: AdminApiLambdaRole
      AssumeRolePolicyDocument:
        Version: "2012-10-17"
        Statement:
          - Effect: Allow
            Principal:
              Service: lambda.amazonaws.com
            Action: sts:AssumeRole
      ManagedPolicyArns:
        - arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
      Policies:
        - PolicyName: DynamoDBReadPolicy
          PolicyDocument:
            Version: "2012-10-17"
            Statement:
              - Effect: Allow
                Action:
                  - dynamodb:Scan
                  - dynamodb:Query
                Resource: !GetAtt ContactFormTable.Arn

  # Cognito User Pool for Admin Authentication
  AdminUserPool:
    Type: AWS::Cognito::UserPool
    Properties:
      UserPoolName: EastonBoostersAdmins
      AdminCreateUserConfig:
        AllowAdminCreateUserOnly: true  # Only admins can create users
      Policies:
        PasswordPolicy:
          MinimumLength: 12
          RequireUppercase: true
          RequireLowercase: true
          RequireNumbers: true
          RequireSymbols: true

  AdminUserPoolClient:
    Type: AWS::Cognito::UserPoolClient
    Properties:
      ClientName: AdminDashboard
      UserPoolId: !Ref AdminUserPool
      ExplicitAuthFlows:
        - ALLOW_USER_SRP_AUTH
        - ALLOW_REFRESH_TOKEN_AUTH

  # API Gateway for Admin API
  AdminApiGateway:
    Type: AWS::ApiGateway::RestApi
    Properties:
      Name: AdminApi
      EndpointConfiguration:
        Types:
          - REGIONAL

  AdminApiResource:
    Type: AWS::ApiGateway::Resource
    Properties:
      RestApiId: !Ref AdminApiGateway
      ParentId: !GetAtt AdminApiGateway.RootResourceId
      PathPart: submissions

  # Cognito Authorizer
  AdminApiAuthorizer:
    Type: AWS::ApiGateway::Authorizer
    Properties:
      Name: CognitoAuthorizer
      Type: COGNITO_USER_POOLS
      IdentitySource: method.request.header.Authorization
      RestApiId: !Ref AdminApiGateway
      ProviderARNs:
        - !GetAtt AdminUserPool.Arn

  AdminApiMethod:
    Type: AWS::ApiGateway::Method
    Properties:
      RestApiId: !Ref AdminApiGateway
      ResourceId: !Ref AdminApiResource
      HttpMethod: GET
      AuthorizationType: COGNITO_USER_POOLS
      AuthorizerId: !Ref AdminApiAuthorizer
      Integration:
        Type: AWS_PROXY
        IntegrationHttpMethod: POST
        Uri: !Sub "arn:aws:apigateway:${AWS::Region}:lambda:path/2015-03-31/functions/${AdminApiLambda.Arn}/invocations"

  AdminApiDeployment:
    Type: AWS::ApiGateway::Deployment
    DependsOn: AdminApiMethod
    Properties:
      RestApiId: !Ref AdminApiGateway
      StageName: prod

  AdminApiLambdaPermission:
    Type: AWS::Lambda::Permission
    Properties:
      FunctionName: !GetAtt AdminApiLambda.Arn
      Action: lambda:InvokeFunction
      Principal: apigateway.amazonaws.com
      SourceArn: !Sub "arn:aws:execute-api:${AWS::Region}:${AWS::AccountId}:${AdminApiGateway}/*/*/*"
```

#### Step 3: Deploy

```bash
# Package Lambda
cd aws/lambda/admin-api
zip ../admin-api.zip index.js
aws s3 cp ../admin-api.zip s3://eastonboosters-website/

# Deploy CloudFormation
aws cloudformation deploy \
  --template-file aws/template.yaml \
  --stack-name easton-boosters-stack \
  --capabilities CAPABILITY_IAM
```

#### Step 4: Create Admin User

```bash
# Get User Pool ID from CloudFormation outputs
USER_POOL_ID=$(aws cloudformation describe-stacks \
  --stack-name easton-boosters-stack \
  --query 'Stacks[0].Outputs[?OutputKey==`AdminUserPoolId`].OutputValue' \
  --output text)

# Create admin user
aws cognito-idp admin-create-user \
  --user-pool-id $USER_POOL_ID \
  --username admin@eastonboosters.org \
  --user-attributes Name=email,Value=admin@eastonboosters.org \
  --temporary-password "TempPassword123!" \
  --message-action SUPPRESS

# User will be prompted to change password on first login
```

#### Step 5: Update Frontend

Install AWS Amplify for Cognito integration:

```bash
npm install aws-amplify @aws-amplify/ui-react
```

Update `src/pages/Admin.tsx` to use Cognito:

```typescript
import { Authenticator } from '@aws-amplify/ui-react';
import { Amplify } from 'aws-amplify';

// Configure Amplify
Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'us-east-2_XXXXXXXXX',
      userPoolClientId: 'XXXXXXXXXXXXXXXXXXXXXXXXXX',
      region: 'us-east-2',
    }
  }
});

// Use Authenticator component
const Admin: React.FC = () => {
  return (
    <Authenticator>
      {({ signOut, user }) => (
        <Container>
          {/* Admin dashboard content */}
          <Button onClick={signOut}>Sign Out</Button>
        </Container>
      )}
    </Authenticator>
  );
};
```

### Option 2: Simple API Key (Less Secure)

For a quick implementation without Cognito:

1. Generate a strong API key:
   ```bash
   openssl rand -hex 32
   ```

2. Store in AWS Secrets Manager or environment variable

3. Verify API key in Lambda:
   ```javascript
   const apiKey = event.headers['x-api-key'];
   if (apiKey !== process.env.ADMIN_API_KEY) {
     return { statusCode: 401, body: 'Unauthorized' };
   }
   ```

4. Pass API key from frontend:
   ```javascript
   fetch(apiUrl, {
     headers: {
       'x-api-key': 'your-secret-key'
     }
   })
   ```

**Warning**: This is less secure than Cognito. The API key could be extracted from the frontend code.

## Frontend Integration

Once the backend API is deployed, update `src/pages/Admin.tsx`:

```typescript
const loadSubmissions = async () => {
  setLoading(true);
  setError("");

  try {
    const response = await fetch('https://your-api-id.execute-api.us-east-2.amazonaws.com/prod/submissions', {
      headers: {
        'Authorization': `Bearer ${authToken}`,  // From Cognito
      },
    });

    if (!response.ok) {
      throw new Error('Failed to load submissions');
    }

    const data = await response.json();
    setSubmissions(data.items);
  } catch (err) {
    setError("Failed to load submissions. Please try again.");
  } finally {
    setLoading(false);
  }
};
```

## Additional Features

### Pagination

For large datasets, implement pagination:

```javascript
// Lambda
const result = await dynamoDb.send(new ScanCommand({
  TableName: TABLE_NAME,
  Limit: 50,
  ExclusiveStartKey: lastEvaluatedKey,
}));

return {
  items: result.Items,
  lastEvaluatedKey: result.LastEvaluatedKey,
};
```

### Mark as Read

Add an update endpoint:

```javascript
// Lambda
await dynamoDb.send(new UpdateCommand({
  TableName: TABLE_NAME,
  Key: { id: submissionId },
  UpdateExpression: 'SET #status = :status',
  ExpressionAttributeNames: { '#status': 'status' },
  ExpressionAttributeValues: { ':status': 'read' },
}));
```

### Email from Dashboard

Integrate with SES to reply to submissions:

```javascript
const ses = new SESClient({});
await ses.send(new SendEmailCommand({
  Source: 'info@eastonboosters.org',
  Destination: { ToAddresses: [submission.email] },
  Message: {
    Subject: { Data: 'Re: Your Contact Form Submission' },
    Body: { Text: { Data: replyMessage } },
  },
}));
```

## Security Best Practices

1. **Never commit secrets**: Use environment variables or Secrets Manager
2. **Use Cognito MFA**: Enable multi-factor authentication for admin users
3. **Audit logs**: Log all admin API access with CloudWatch
4. **Regular reviews**: Review admin user list quarterly
5. **Least privilege**: Grant minimum necessary permissions
6. **Session timeouts**: Implement automatic logout after inactivity

## Monitoring

Add CloudWatch alarms for:
- Admin API errors
- Failed authentication attempts
- Unusual access patterns

## Cost Estimate

- **Cognito**: First 50,000 MAUs free, then $0.0055/MAU
- **Lambda**: ~$0.20 per 1M requests
- **API Gateway**: ~$3.50 per 1M requests
- **DynamoDB Scan**: Included in read capacity

**Estimated cost for light admin use**: < $1/month

## Troubleshooting

### Issue: 401 Unauthorized

**Solution**: Check that the Cognito token is valid and included in the Authorization header.

### Issue: CORS errors

**Solution**: Ensure API Gateway has proper CORS configuration and the Lambda returns correct headers.

### Issue: Empty submissions list

**Solution**: Verify the Lambda has DynamoDB:Scan permissions and is querying the correct table.

## Support

For implementation assistance:
1. Review AWS Cognito documentation
2. Test Lambda function independently
3. Check CloudWatch logs for errors
4. Verify IAM permissions
