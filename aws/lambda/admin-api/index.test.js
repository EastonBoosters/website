const { describe, it, expect, beforeEach, vi } = require("@jest/globals");

// Mock AWS SDK
const mockScan = vi.fn();
vi.mock("@aws-sdk/client-dynamodb", () => ({
  DynamoDBClient: vi.fn(() => ({})),
}));

vi.mock("@aws-sdk/lib-dynamodb", () => ({
  DynamoDBDocumentClient: {
    from: vi.fn(() => ({
      send: mockScan,
    })),
  },
  ScanCommand: vi.fn((params) => params),
}));

// Mock Google OAuth
const mockVerifyIdToken = vi.fn();
vi.mock("google-auth-library", () => ({
  OAuth2Client: vi.fn(() => ({
    verifyIdToken: mockVerifyIdToken,
  })),
}));

// Set environment variables
process.env.TABLE_NAME = "test-table";
process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";

const { handler } = require("./index");

describe("Admin API Lambda", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("CORS Preflight", () => {
    it("should handle OPTIONS request", async () => {
      const event = {
        httpMethod: "OPTIONS",
        headers: {},
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(response.headers["Access-Control-Allow-Origin"]).toBe("https://eastonboosters.org");
      expect(response.headers["Access-Control-Allow-Methods"]).toBe("GET,OPTIONS");
    });
  });

  describe("Authentication", () => {
    it("should return 401 without Authorization header", async () => {
      const event = {
        httpMethod: "GET",
        headers: {},
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(401);
      expect(JSON.parse(response.body).error).toBe("Unauthorized");
    });

    it("should return 401 with invalid Authorization format", async () => {
      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "InvalidFormat token123",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(401);
      expect(JSON.parse(response.body).error).toBe("Unauthorized");
    });

    it("should return 403 with invalid Google token", async () => {
      mockVerifyIdToken.mockRejectedValueOnce(new Error("Invalid token"));

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer invalid-token",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(403);
      expect(JSON.parse(response.body).message).toBe("Invalid token");
    });

    it("should return 403 for non-eastonboosters.org domain", async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        getPayload: () => ({
          email: "user@otherdomain.com",
          email_verified: true,
          name: "Test User",
          picture: "https://example.com/pic.jpg",
          sub: "123456",
        }),
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(403);
      expect(JSON.parse(response.body).message).toContain("eastonboosters.org");
    });

    it("should return 403 for unverified email", async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        getPayload: () => ({
          email: "admin@eastonboosters.org",
          email_verified: false,
          name: "Test User",
          picture: "https://example.com/pic.jpg",
          sub: "123456",
        }),
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(403);
      expect(JSON.parse(response.body).message).toBe("Email not verified");
    });
  });

  describe("Successful Requests", () => {
    beforeEach(() => {
      mockVerifyIdToken.mockResolvedValue({
        getPayload: () => ({
          email: "admin@eastonboosters.org",
          email_verified: true,
          name: "Admin User",
          picture: "https://example.com/pic.jpg",
          sub: "123456",
        }),
      });
    });

    it("should return submissions for valid authenticated request", async () => {
      const mockSubmissions = [
        {
          id: "1",
          name: "John Doe",
          email: "john@example.com",
          message: "Test message",
          createdAt: "2025-10-11T10:00:00Z",
          expiresAt: 1234567890,
        },
        {
          id: "2",
          name: "Jane Smith",
          email: "jane@example.com",
          message: "Another message",
          createdAt: "2025-10-11T11:00:00Z",
          expiresAt: 1234567891,
        },
      ];

      mockScan.mockResolvedValueOnce({
        Items: mockSubmissions,
        Count: 2,
        LastEvaluatedKey: null,
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
        queryStringParameters: {},
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.submissions).toHaveLength(2);
      expect(body.count).toBe(2);
      expect(body.user.email).toBe("admin@eastonboosters.org");
    });

    it("should sort submissions by createdAt (most recent first)", async () => {
      const mockSubmissions = [
        { id: "1", createdAt: "2025-10-11T10:00:00Z", name: "First" },
        { id: "2", createdAt: "2025-10-11T12:00:00Z", name: "Third" },
        { id: "3", createdAt: "2025-10-11T11:00:00Z", name: "Second" },
      ];

      mockScan.mockResolvedValueOnce({
        Items: mockSubmissions,
        Count: 3,
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.submissions[0].name).toBe("Third"); // Most recent
      expect(body.submissions[1].name).toBe("Second");
      expect(body.submissions[2].name).toBe("First"); // Oldest
    });

    it("should handle pagination with limit parameter", async () => {
      mockScan.mockResolvedValueOnce({
        Items: [],
        Count: 0,
        LastEvaluatedKey: { id: "last-key" },
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
        queryStringParameters: {
          limit: "25",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.lastEvaluatedKey).toBeTruthy();
      expect(mockScan).toHaveBeenCalledWith(
        expect.objectContaining({
          Limit: 25,
        })
      );
    });

    it("should handle pagination with lastKey parameter", async () => {
      const lastKey = { id: "previous-key" };
      const encodedKey = encodeURIComponent(JSON.stringify(lastKey));

      mockScan.mockResolvedValueOnce({
        Items: [],
        Count: 0,
      });

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
        queryStringParameters: {
          lastKey: encodedKey,
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(mockScan).toHaveBeenCalledWith(
        expect.objectContaining({
          ExclusiveStartKey: lastKey,
        })
      );
    });
  });

  describe("Error Handling", () => {
    beforeEach(() => {
      mockVerifyIdToken.mockResolvedValue({
        getPayload: () => ({
          email: "admin@eastonboosters.org",
          email_verified: true,
          name: "Admin User",
          picture: "https://example.com/pic.jpg",
          sub: "123456",
        }),
      });
    });

    it("should return 500 on DynamoDB error", async () => {
      mockScan.mockRejectedValueOnce(new Error("DynamoDB error"));

      const event = {
        httpMethod: "GET",
        headers: {
          Authorization: "Bearer valid-token",
        },
      };

      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body).error).toBe("Internal Server Error");
    });
  });
});
