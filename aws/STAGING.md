# Staging Environment Setup

This document explains how to deploy and use the staging environment for the Easton Boosters website.

## Overview

The staging environment is a complete duplicate of the production infrastructure with some key differences:
- **Separate AWS resources** (Lambda, API Gateway, DynamoDB tables)
- **Lower rate limits** (100 emails/month vs 3,000 in production)
- **Shorter log retention** (7 days vs 30 days in production)
- **More permissive CORS** (allows all origins for easier testing)
- **No CloudWatch alarms** (reduces notification noise)

## Deploying Staging

### Prerequisites
- AWS CLI configured with appropriate credentials
- Lambda code uploaded to S3 bucket `eastonboosters-website`

### Deploy Command

```bash
aws cloudformation deploy \
  --template-file aws/template-staging.yaml \
  --stack-name easton-boosters-staging \
  --capabilities CAPABILITY_IAM \
  --region us-east-2
```

### Post-Deployment

1. **Get the Staging API URL**:
   ```bash
   aws cloudformation describe-stacks \
     --stack-name easton-boosters-staging \
     --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayInvokeURL`].OutputValue' \
     --output text
   ```

2. **Set reCAPTCHA Secret** (optional for staging):
   ```bash
   aws lambda update-function-configuration \
     --function-name ContactFormLambda-Staging \
     --environment Variables={TABLE_NAME=EastonBoostersContactForm-Staging,RATE_LIMIT_TABLE_NAME=EastonBoostersRateLimit-Staging,SES_EMAIL=info@eastonboosters.org,MONTHLY_EMAIL_LIMIT=100,RECAPTCHA_SECRET_KEY=your-secret-key}
   ```

## Using Staging

### Frontend Development

Update your `.env.local` file for local development:

```bash
VITE_API_GATEWAY_URL=https://[YOUR-API-ID].execute-api.us-east-2.amazonaws.com/staging/contact
VITE_RECAPTCHA_SITE_KEY=your-site-key
```

### Running Integration Tests

Integration tests can safely run against staging:

```bash
# Set environment variables
export API_GATEWAY_URL="https://[YOUR-API-ID].execute-api.us-east-2.amazonaws.com/staging/contact"
export TABLE_NAME="EastonBoostersContactForm-Staging"

# Run integration tests
cd aws/lambda/contact-form
npm test -- integration.test.js
```

### Manual Testing

You can manually test the staging API with curl:

```bash
curl -X POST https://[YOUR-API-ID].execute-api.us-east-2.amazonaws.com/staging/contact \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "message": "This is a test message from staging"
  }'
```

## Differences from Production

| Feature | Production | Staging |
|---------|-----------|---------|
| Stack Name | easton-boosters-stack | easton-boosters-staging |
| Lambda Function | ContactFormLambda | ContactFormLambda-Staging |
| API Gateway Stage | prod | staging |
| DynamoDB Tables | EastonBoostersContactForm<br/>EastonBoostersRateLimit | EastonBoostersContactForm-Staging<br/>EastonBoostersRateLimit-Staging |
| Monthly Email Limit | 3,000 | 100 |
| Log Retention | 30 days | 7 days |
| CORS Origins | eastonboosters.org only | All origins (*) |
| CloudWatch Alarms | Yes (3 alarms) | No |
| Rate Limit | 10 req/s | 20 req/s |

## Monitoring Staging

### View Lambda Logs

```bash
aws logs tail /aws/lambda/ContactFormLambda-Staging --follow
```

### Check DynamoDB Tables

```bash
# View contact submissions
aws dynamodb scan \
  --table-name EastonBoostersContactForm-Staging \
  --max-items 10

# View rate limit status
aws dynamodb scan \
  --table-name EastonBoostersRateLimit-Staging
```

### View API Gateway Logs

```bash
# Enable API Gateway logging first (one-time setup)
aws apigateway update-stage \
  --rest-api-id [YOUR-API-ID] \
  --stage-name staging \
  --patch-operations op=replace,path=/loggingLevel,value=INFO
```

## Cleanup

To delete the staging environment and all its resources:

```bash
# Delete CloudFormation stack
aws cloudformation delete-stack --stack-name easton-boosters-staging

# Wait for deletion to complete
aws cloudformation wait stack-delete-complete --stack-name easton-boosters-staging

# Verify deletion
aws cloudformation describe-stacks --stack-name easton-boosters-staging
# Should return: Stack with id easton-boosters-staging does not exist
```

**Note**: DynamoDB tables and data will be permanently deleted. Make sure to export any data you need before cleanup.

## CI/CD with Staging

You can add a staging deployment step to GitHub Actions:

```yaml
- name: Deploy to Staging
  if: github.ref == 'refs/heads/develop'  # or your staging branch
  run: |
    aws cloudformation deploy \
      --template-file aws/template-staging.yaml \
      --stack-name easton-boosters-staging \
      --capabilities CAPABILITY_IAM

    # Run integration tests against staging
    API_URL=$(aws cloudformation describe-stacks \
      --stack-name easton-boosters-staging \
      --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayInvokeURL`].OutputValue' \
      --output text)

    cd aws/lambda/contact-form
    API_GATEWAY_URL=$API_URL TABLE_NAME=EastonBoostersContactForm-Staging npm test -- integration.test.js
```

## Best Practices

1. **Use staging for all new features** before deploying to production
2. **Run integration tests** against staging to catch issues early
3. **Test with realistic data** but use fake email addresses
4. **Clean up test data** periodically to keep costs low
5. **Monitor staging** occasionally to ensure it matches production behavior
6. **Keep staging in sync** with production infrastructure changes

## Troubleshooting

### Issue: Lambda can't find index.js

**Solution**: Ensure the contact-form.zip file is uploaded to S3 and has the correct structure:
```bash
cd aws/lambda/contact-form
zip ../contact-form.zip index.js
aws s3 cp ../contact-form.zip s3://eastonboosters-website/
```

### Issue: CORS errors in browser

**Solution**: Staging allows all origins by default. If you still see CORS errors, check that your requests include proper headers:
```javascript
fetch(stagingUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(data)
})
```

### Issue: Rate limit reached quickly

**Solution**: Staging has a lower monthly limit (100). You can either:
1. Increase the limit in template-staging.yaml
2. Manually reset the counter in DynamoDB:
```bash
aws dynamodb delete-item \
  --table-name EastonBoostersRateLimit-Staging \
  --key '{"monthYear": {"S": "2025-10"}}'
```

## Cost Considerations

Staging environment costs are minimal with pay-per-use pricing:
- **Lambda**: ~$0.20/million requests
- **DynamoDB**: Pay-per-request, minimal with low usage
- **API Gateway**: ~$3.50/million requests
- **CloudWatch Logs**: ~$0.50/GB ingested

**Estimated monthly cost for light staging use**: < $1

## Support

For issues with the staging environment, check:
1. CloudWatch Logs for Lambda errors
2. API Gateway execution logs
3. DynamoDB table status
4. CloudFormation stack events for deployment issues
