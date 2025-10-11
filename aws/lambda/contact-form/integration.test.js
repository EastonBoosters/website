/**
 * Integration tests for contact form API
 *
 * These tests interact with the actual deployed AWS infrastructure.
 * They should be run against a staging/test environment, not production.
 *
 * Prerequisites:
 * - AWS credentials configured
 * - API Gateway URL set in environment variable
 * - Test data cleanup after tests
 */

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, QueryCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb");

// Configuration
const API_URL = process.env.VITE_API_GATEWAY_URL || process.env.API_GATEWAY_URL;
const TABLE_NAME = process.env.TABLE_NAME || "EastonBoostersContactForm";
const TEST_EMAIL_PREFIX = "integration-test-";

// Skip tests if no API URL is provided
const describeOrSkip = API_URL ? describe : describe.skip;

describeOrSkip("Contact Form API Integration Tests", () => {
  let testSubmissionIds = [];

  afterAll(async () => {
    // Cleanup: Remove test submissions from DynamoDB
    if (testSubmissionIds.length > 0) {
      const dynamoClient = new DynamoDBClient({});
      const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);

      console.log(`Cleaning up ${testSubmissionIds.length} test submissions...`);

      for (const id of testSubmissionIds) {
        try {
          await dynamoDb.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: { id },
          }));
        } catch (error) {
          console.error(`Failed to delete test submission ${id}:`, error.message);
        }
      }
    }
  });

  describe("Valid Submissions", () => {
    it("should accept a valid contact form submission", async () => {
      const timestamp = Date.now();
      const payload = {
        name: "Integration Test User",
        email: `${TEST_EMAIL_PREFIX}${timestamp}@example.com`,
        message: "This is an integration test message.",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(200);

      const data = await response.json();
      expect(data.message).toBe("Submission successful!");

      // Track for cleanup (we don't have the ID from response, so we'll query later)
      testSubmissionIds.push(`integration-test-${timestamp}`);
    }, 30000); // 30 second timeout

    it("should handle special characters in message", async () => {
      const timestamp = Date.now();
      const payload = {
        name: "Test User",
        email: `${TEST_EMAIL_PREFIX}${timestamp}@example.com`,
        message: "Test message with special chars: !@#$%^&*()",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(200);
    }, 30000);
  });

  describe("Invalid Submissions", () => {
    it("should reject submission with missing name", async () => {
      const payload = {
        email: `${TEST_EMAIL_PREFIX}${Date.now()}@example.com`,
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.message).toContain("Missing required fields");
    }, 30000);

    it("should reject submission with missing email", async () => {
      const payload = {
        name: "Test User",
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.message).toContain("Missing required fields");
    }, 30000);

    it("should reject submission with missing message", async () => {
      const payload = {
        name: "Test User",
        email: `${TEST_EMAIL_PREFIX}${Date.now()}@example.com`,
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.message).toContain("Missing required fields");
    }, 30000);

    it("should reject submission with invalid email format", async () => {
      const payload = {
        name: "Test User",
        email: "not-an-email",
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.message).toBe("Invalid email format.");
    }, 30000);

    it("should reject submission with invalid JSON", async () => {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: "invalid json{",
      });

      expect(response.status).toBe(400);

      const data = await response.json();
      expect(data.message).toContain("Invalid JSON format");
    }, 30000);
  });

  describe("CORS", () => {
    it("should include CORS headers for eastonboosters.org", async () => {
      const payload = {
        name: "Test User",
        email: `${TEST_EMAIL_PREFIX}${Date.now()}@example.com`,
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.headers.get("access-control-allow-origin")).toBe("https://eastonboosters.org");
      expect(response.headers.get("access-control-allow-methods")).toBe("POST,OPTIONS");
    }, 30000);

    it("should include CORS headers for www.eastonboosters.org", async () => {
      const payload = {
        name: "Test User",
        email: `${TEST_EMAIL_PREFIX}${Date.now()}@example.com`,
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://www.eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.headers.get("access-control-allow-origin")).toBe("https://www.eastonboosters.org");
    }, 30000);
  });

  describe("Input Sanitization", () => {
    it("should sanitize newlines from message", async () => {
      const timestamp = Date.now();
      const payload = {
        name: "Test User",
        email: `${TEST_EMAIL_PREFIX}${timestamp}@example.com`,
        message: "Line1\nLine2\r\nLine3",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      expect(response.status).toBe(200);

      // Note: To fully verify sanitization, you would need to query DynamoDB
      // and check that the stored message has spaces instead of newlines.
      // This would require additional setup for integration tests.
    }, 30000);

    it("should enforce maximum length limits", async () => {
      const timestamp = Date.now();
      const payload = {
        name: "A".repeat(200), // Over 100 char limit
        email: `${TEST_EMAIL_PREFIX}${timestamp}@example.com`,
        message: "B".repeat(10000), // Over 5000 char limit
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      // Should still succeed because sanitization truncates
      expect(response.status).toBe(200);
    }, 30000);
  });

  describe("Error Messages", () => {
    it("should not expose internal error details", async () => {
      // This test assumes that certain errors don't expose stack traces
      const payload = {
        name: "Test User",
        email: "invalid-email",
        message: "Test message",
      };

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://eastonboosters.org",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      // Error message should not contain stack traces or AWS-specific details
      expect(data.message).not.toContain("Error:");
      expect(data.message).not.toContain("at ");
      expect(data.message).not.toContain("DynamoDB");
      expect(data.message).not.toContain("SES");
      expect(data.error).toBeUndefined();
      expect(data.stack).toBeUndefined();
    }, 30000);
  });
});

// Export test utilities for manual testing
module.exports = {
  API_URL,
  TEST_EMAIL_PREFIX,
};
