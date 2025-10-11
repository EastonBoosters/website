// Mock AWS SDK v3
const mockSend = jest.fn();
const mockFrom = jest.fn();

jest.mock("@aws-sdk/client-dynamodb", () => {
  return {
    DynamoDBClient: jest.fn(() => ({})),
  };
});

jest.mock("@aws-sdk/lib-dynamodb", () => {
  return {
    DynamoDBDocumentClient: {
      from: jest.fn(() => ({
        send: mockSend,
      })),
    },
    PutCommand: jest.fn((params) => params),
    GetCommand: jest.fn((params) => params),
    UpdateCommand: jest.fn((params) => params),
  };
});

jest.mock("@aws-sdk/client-ses", () => {
  return {
    SESClient: jest.fn(() => ({
      send: mockSend,
    })),
    SendEmailCommand: jest.fn((params) => params),
  };
});

// Mock fetch for reCAPTCHA
global.fetch = jest.fn();

const { handler } = require("./index");

describe("Contact Form Lambda", () => {
  beforeEach(() => {
    // Clear all mocks
    mockSend.mockClear();
    jest.clearAllMocks();

    // Default mock implementation
    mockSend.mockResolvedValue({});

    // Mock fetch for reCAPTCHA (default success)
    global.fetch.mockResolvedValue({
      json: async () => ({ success: true, score: 0.9 }),
    });

    // Set environment variables
    process.env.TABLE_NAME = "test-table";
    process.env.RATE_LIMIT_TABLE_NAME = "test-rate-limit-table";
    process.env.SES_EMAIL = "test@example.com";
    process.env.MONTHLY_EMAIL_LIMIT = "3000";
    process.env.RECAPTCHA_SECRET_KEY = "test-secret-key";
  });

  afterEach(() => {
    delete process.env.TABLE_NAME;
    delete process.env.RATE_LIMIT_TABLE_NAME;
    delete process.env.SES_EMAIL;
    delete process.env.MONTHLY_EMAIL_LIMIT;
    delete process.env.RECAPTCHA_SECRET_KEY;
  });

  const createValidEvent = (overrides = {}) => ({
    httpMethod: "POST",
    headers: {
      origin: "https://eastonboosters.org",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      name: "Test User",
      email: "test@example.com",
      message: "This is a test message.",
      recaptchaToken: "test-token",
      ...overrides,
    }),
  });

  describe("Input Sanitization", () => {
    it("should sanitize newlines from message input", async () => {
      const event = createValidEvent({
        message: "Line1\nLine2\r\nLine3",
      });

      // Mock rate limit check
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      // Mock DynamoDB put
      mockSend.mockResolvedValueOnce({});
      // Mock SES send
      mockSend.mockResolvedValueOnce({});
      // Mock rate limit update
      mockSend.mockResolvedValueOnce({});

      const response = await handler(event);

      expect(response.statusCode).toBe(200);

      // Find the PutCommand call for the contact form submission
      const putCalls = mockSend.mock.calls.filter(call =>
        call[0].TableName === "test-table"
      );
      expect(putCalls.length).toBeGreaterThan(0);

      const submissionData = putCalls[0][0].Item;
      expect(submissionData.message).toBe("Line1 Line2 Line3");
    });

    it("should enforce maximum length limits", async () => {
      const longName = "A".repeat(200);
      const longMessage = "B".repeat(10000);

      const event = createValidEvent({
        name: longName,
        message: longMessage,
      });

      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const response = await handler(event);

      expect(response.statusCode).toBe(200);

      const putCalls = mockSend.mock.calls.filter(call =>
        call[0].TableName === "test-table"
      );
      const submissionData = putCalls[0][0].Item;

      expect(submissionData.name.length).toBeLessThanOrEqual(100);
      expect(submissionData.message.length).toBeLessThanOrEqual(5000);
    });

    it("should reject empty input after sanitization", async () => {
      const event = createValidEvent({
        name: "   \n\r\n   ",
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toBe("Invalid input data.");
      expect(mockSend).not.toHaveBeenCalled();
    });
  });

  describe("Email Validation", () => {
    it("should reject invalid email format", async () => {
      const event = createValidEvent({
        email: "not-an-email",
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toBe("Invalid email format.");
      expect(mockSend).not.toHaveBeenCalled();
    });

    it("should reject email without @", async () => {
      const event = createValidEvent({
        email: "testexample.com",
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toBe("Invalid email format.");
    });

    it("should reject email without domain", async () => {
      const event = createValidEvent({
        email: "test@",
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toBe("Invalid email format.");
    });

    it("should reject email that is too long", async () => {
      const longEmail = "a".repeat(250) + "@example.com";
      const event = createValidEvent({
        email: longEmail,
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toBe("Invalid email format.");
    });

    it("should accept valid email formats", async () => {
      const validEmails = [
        "test@example.com",
        "user+tag@domain.co.uk",
        "name.surname@company.org",
      ];

      for (const email of validEmails) {
        mockSend.mockClear();
        mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
        mockSend.mockResolvedValueOnce({});
        mockSend.mockResolvedValueOnce({});
        mockSend.mockResolvedValueOnce({});

        const event = createValidEvent({ email });
        const response = await handler(event);

        expect(response.statusCode).toBe(200);
      }
    });
  });

  describe("Rate Limiting", () => {
    it("should reject submission when monthly limit is reached", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 3000 } });

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(429);
      expect(JSON.parse(response.body).message).toContain("Monthly email limit reached");
    });

    it("should increment rate limit counter on successful submission", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 5 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(200);

      // The Lambda creates DynamoDB clients twice, but mockSend is called for:
      // 1. GetCommand for rate limit check (from first client)
      // 2. PutCommand for contact form (from second client)
      // 3. SendEmailCommand for SES (from second client)
      // 4. UpdateCommand for rate limit update (from second client)

      // Find the UpdateCommand call
      const updateCalls = mockSend.mock.calls.filter(call =>
        call[0].UpdateExpression
      );
      expect(updateCalls.length).toBe(1);
    });

    it("should continue if rate limit check fails", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      mockSend.mockRejectedValueOnce(new Error("DynamoDB error"));
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(200);

      consoleErrorSpy.mockRestore();
    });
  });

  describe("reCAPTCHA Verification", () => {
    it("should reject submission with invalid reCAPTCHA token", async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({
          success: false,
          "error-codes": ["invalid-input-response"]
        }),
      });

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toContain("reCAPTCHA verification failed");
    });

    it("should reject submission with low reCAPTCHA score", async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: true, score: 0.3 }),
      });

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toContain("reCAPTCHA verification failed");
    });

    it("should accept submission with valid reCAPTCHA token and score", async () => {
      global.fetch.mockResolvedValueOnce({
        json: async () => ({ success: true, score: 0.9 }),
      });

      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
    });

    it("should continue if reCAPTCHA verification fails", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      global.fetch.mockRejectedValueOnce(new Error("Network error"));

      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(200);

      consoleErrorSpy.mockRestore();
    });

    it("should work without reCAPTCHA token", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      delete JSON.parse(event.body).recaptchaToken;
      event.body = JSON.stringify(JSON.parse(event.body));

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
    });
  });

  describe("CORS Headers", () => {
    it("should include CORS headers for eastonboosters.org", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.headers["Access-Control-Allow-Origin"]).toBe("https://eastonboosters.org");
      expect(response.headers["Access-Control-Allow-Methods"]).toBe("POST,OPTIONS");
    });

    it("should include CORS headers for www.eastonboosters.org", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      event.headers.origin = "https://www.eastonboosters.org";

      const response = await handler(event);

      expect(response.headers["Access-Control-Allow-Origin"]).toBe("https://www.eastonboosters.org");
    });

    it("should default to eastonboosters.org for unknown origins", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      event.headers.origin = "https://malicious-site.com";

      const response = await handler(event);

      expect(response.headers["Access-Control-Allow-Origin"]).toBe("https://eastonboosters.org");
    });
  });

  describe("Error Handling", () => {
    it("should return 405 for non-POST methods", async () => {
      const event = createValidEvent();
      event.httpMethod = "GET";

      const response = await handler(event);

      expect(response.statusCode).toBe(405);
      expect(response.headers.Allow).toBe("POST");
    });

    it("should return 400 for invalid JSON", async () => {
      const event = createValidEvent();
      event.body = "invalid json{";

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toContain("Invalid JSON format");
    });

    it("should return 400 for missing required fields", async () => {
      const event = createValidEvent({ name: "", email: "", message: "" });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body).message).toContain("Missing required fields");
    });

    it("should return generic error message on DynamoDB failure", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockRejectedValueOnce(new Error("DynamoDB error"));

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body).message).toBe("An internal error occurred. Please try again later.");
      // Should not expose error details
      expect(JSON.parse(response.body).message).not.toContain("DynamoDB");

      consoleErrorSpy.mockRestore();
    });

    it("should return generic error message on SES failure", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      mockSend.mockResolvedValueOnce({ Item: { emailCount: 0 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockRejectedValueOnce(new Error("SES error"));

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body).message).toBe("An internal error occurred. Please try again later.");
      // Should not expose error details
      expect(JSON.parse(response.body).message).not.toContain("SES");

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Success Cases", () => {
    it("should save to DynamoDB and send email on valid submission", async () => {
      mockSend.mockResolvedValueOnce({ Item: { emailCount: 5 } });
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});
      mockSend.mockResolvedValueOnce({});

      const event = createValidEvent();
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body).message).toBe("Submission successful!");

      // Verify rate limit check was called (GetCommand has Key but no UpdateExpression)
      const getRateLimitCalls = mockSend.mock.calls.filter(call =>
        call[0].Key && call[0].Key.monthYear && !call[0].UpdateExpression
      );
      expect(getRateLimitCalls.length).toBe(1);

      // Verify DynamoDB put was called for contact form
      const putCalls = mockSend.mock.calls.filter(call =>
        call[0].TableName === "test-table" && call[0].Item
      );
      expect(putCalls.length).toBe(1);

      const submissionData = putCalls[0][0].Item;
      expect(submissionData.name).toBe("Test User");
      expect(submissionData.email).toBe("test@example.com");
      expect(submissionData.message).toBe("This is a test message.");
      expect(submissionData.id).toBeDefined();
      expect(submissionData.createdAt).toBeDefined();
      expect(submissionData.expiresAt).toBeDefined();
      expect(typeof submissionData.expiresAt).toBe("number");

      // Verify rate limit counter was updated
      const updateCalls = mockSend.mock.calls.filter(call =>
        call[0].UpdateExpression
      );
      expect(updateCalls.length).toBe(1);
    });
  });
});
