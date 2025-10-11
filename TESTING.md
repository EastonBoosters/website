# Testing Strategy - Easton Boosters Website

This document outlines the testing strategy for the Easton Boosters website, with a focus on the contact form functionality and AWS Lambda backend.

## Table of Contents

1. [Overview](#overview)
2. [Test Types](#test-types)
3. [Unit Tests](#unit-tests)
4. [Integration Tests](#integration-tests)
5. [Running Tests](#running-tests)
6. [CI/CD Integration](#cicd-integration)
7. [Test Coverage](#test-coverage)
8. [Future Improvements](#future-improvements)

## Overview

The testing infrastructure consists of two primary layers:

- **Unit Tests**: Test individual Lambda functions in isolation with mocked AWS services
- **Integration Tests**: Test the full contact form flow against deployed AWS infrastructure

All tests are automated through GitHub Actions to ensure code quality before deployment.

## Test Types

### Unit Tests

**Location**: `aws/lambda/contact-form/index.test.js`

**Purpose**: Verify Lambda function logic without making actual AWS API calls

**Coverage Areas**:
- Input sanitization (newline removal, length limits)
- Email validation (format, length, required fields)
- Rate limiting (monthly limits, counter increments)
- reCAPTCHA verification (token validation, score thresholds)
- CORS headers (origin validation, proper headers)
- Error handling (generic messages, no detail leakage)
- Success cases (DynamoDB storage, SES email sending)

**Technology Stack**:
- Jest (test framework)
- AWS SDK v3 mocks
- Node.js 22.x runtime

**Test Count**: 25 tests covering all major functionality

### Integration Tests

**Location**: `aws/lambda/contact-form/integration.test.js`

**Purpose**: Verify end-to-end functionality against real AWS infrastructure

**Coverage Areas**:
- Valid submissions (real API calls)
- Invalid submissions (validation errors)
- CORS functionality (origin headers)
- Input sanitization (in production environment)
- Error message security (no internal details exposed)

**Prerequisites**:
- AWS credentials configured
- API Gateway URL set in environment variable
- DynamoDB table access for cleanup

**Note**: Integration tests are currently disabled in CI/CD to avoid unnecessary API calls and email sends. They can be enabled manually by setting the GitHub Actions conditional to `true` in `.github/workflows/deploy.yml`.

## Unit Tests

### Running Unit Tests Locally

```bash
cd aws/lambda/contact-form
npm install
npm test
```

### Test Structure

Each test suite is organized by functionality:

```javascript
describe("Contact Form Lambda", () => {
  describe("Input Sanitization", () => {
    // Tests for sanitizing newlines, enforcing length limits
  });

  describe("Email Validation", () => {
    // Tests for email format validation
  });

  describe("Rate Limiting", () => {
    // Tests for monthly email limits
  });

  describe("reCAPTCHA Verification", () => {
    // Tests for bot protection
  });

  describe("CORS Headers", () => {
    // Tests for cross-origin requests
  });

  describe("Error Handling", () => {
    // Tests for error message sanitization
  });

  describe("Success Cases", () => {
    // Tests for successful submissions
  });
});
```

### Key Test Examples

#### Input Sanitization Test

```javascript
it("should sanitize newlines from message input", async () => {
  const event = createValidEvent({
    message: "Line1\nLine2\r\nLine3",
  });

  const response = await handler(event);

  expect(response.statusCode).toBe(200);
  expect(submissionData.message).toBe("Line1 Line2 Line3");
});
```

#### Email Validation Test

```javascript
it("should reject invalid email format", async () => {
  const event = createValidEvent({
    email: "not-an-email",
  });

  const response = await handler(event);

  expect(response.statusCode).toBe(400);
  expect(JSON.parse(response.body).message).toBe("Invalid email format.");
});
```

#### Rate Limiting Test

```javascript
it("should reject submission when monthly limit is reached", async () => {
  mockSend.mockResolvedValueOnce({ Item: { emailCount: 3000 } });

  const event = createValidEvent();
  const response = await handler(event);

  expect(response.statusCode).toBe(429);
  expect(JSON.parse(response.body).message).toContain("Monthly email limit reached");
});
```

## Integration Tests

### Running Integration Tests Locally

```bash
# Set environment variables
export API_GATEWAY_URL="https://your-api-id.execute-api.us-east-2.amazonaws.com/prod"
export TABLE_NAME="EastonBoostersContactForm"

# Run tests
cd aws/lambda/contact-form
npm test -- integration.test.js
```

### Test Cleanup

Integration tests automatically clean up test submissions from DynamoDB after completion to avoid polluting production data.

Test emails use the prefix `integration-test-` for easy identification.

### Security Considerations

Integration tests should be run against a staging environment when available. Running against production should be done sparingly to avoid:
- Unnecessary SES email sends
- Rate limit consumption
- Production data pollution

## Running Tests

### Local Development

```bash
# Run all unit tests
cd aws/lambda/contact-form
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- index.test.js

# Run with coverage
npm test -- --coverage
```

### CI/CD (GitHub Actions)

Tests run automatically on every push to the `main` branch:

1. **Pre-build**: Unit tests run before building/deploying
2. **Post-deployment**: Integration tests (optional, currently disabled)

If unit tests fail, the deployment is aborted.

## CI/CD Integration

### GitHub Actions Workflow

**File**: `.github/workflows/deploy.yml`

**Test Steps**:

1. **Lambda Unit Tests** (Lines 26-30)
   - Runs before build
   - Failure blocks deployment
   - Tests all Lambda functionality

2. **Integration Tests** (Lines 72-79)
   - Currently disabled (`if: ${{ false }}`)
   - Can be enabled by changing condition to `true`
   - Runs after AWS deployment
   - Tests real API endpoints

### Enabling Integration Tests in CI/CD

To enable integration tests in GitHub Actions:

1. Edit `.github/workflows/deploy.yml`
2. Change line 73 from `if: ${{ false }}` to `if: ${{ true }}`
3. Commit and push changes

**Warning**: This will send real emails and consume rate limits on every deployment.

## Test Coverage

### Current Coverage

| Area | Coverage | Notes |
|------|----------|-------|
| Input Sanitization | 100% | All edge cases tested |
| Email Validation | 100% | RFC 5321 compliant |
| Rate Limiting | 100% | Including failure scenarios |
| reCAPTCHA | 100% | Valid, invalid, and error cases |
| CORS | 100% | Both allowed origins |
| Error Handling | 100% | Generic messages only |
| Success Flow | 100% | Full submission path |

### Coverage Metrics

To generate coverage reports:

```bash
cd aws/lambda/contact-form
npm test -- --coverage
```

This will generate a coverage report showing:
- Line coverage
- Branch coverage
- Function coverage
- Statement coverage

## Future Improvements

### Short-term

1. **Frontend Unit Tests**
   - Test Contact form component
   - Test reCAPTCHA integration
   - Test form validation logic

2. **E2E Tests**
   - Use Playwright or Cypress
   - Test full user flow from frontend to backend
   - Test visual regression

3. **Performance Tests**
   - Load testing for Lambda
   - API Gateway throughput tests
   - DynamoDB query performance

### Long-term

1. **Staging Environment**
   - Separate AWS stack for testing
   - Integration tests run against staging
   - No impact on production

2. **Contract Tests**
   - Test API contract compliance
   - Ensure frontend/backend compatibility
   - Catch breaking changes early

3. **Security Tests**
   - Automated OWASP vulnerability scans
   - Dependency security audits
   - Penetration testing

4. **Monitoring Tests**
   - Synthetic monitoring with CloudWatch
   - Continuous health checks
   - Alert validation

## Best Practices

### Writing Tests

1. **Keep tests isolated**: Each test should be independent
2. **Mock external dependencies**: Don't make real AWS calls in unit tests
3. **Use descriptive names**: Test names should clearly describe what's being tested
4. **Test edge cases**: Include boundary conditions and error scenarios
5. **Clean up test data**: Integration tests should clean up after themselves

### Debugging Failed Tests

1. **Check test output**: Jest provides detailed error messages
2. **Run tests locally**: Reproduce failures on your machine
3. **Use `console.log`**: Add logging to understand test flow
4. **Run single test**: Use `npm test -- -t "test name"` to focus
5. **Check mocks**: Ensure mocks return expected values

### Maintaining Tests

1. **Update tests with code changes**: Keep tests in sync with implementation
2. **Refactor test utilities**: Extract common setup into helper functions
3. **Review test coverage**: Aim for high coverage but focus on critical paths
4. **Document test intent**: Add comments explaining complex test scenarios

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [AWS SDK v3 Testing](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/tests-unit.html)
- [GitHub Actions Testing](https://docs.github.com/en/actions/automating-builds-and-tests)

## Contact

For questions about testing strategy, contact the development team or open an issue in the repository.
