const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, ScanCommand } = require("@aws-sdk/lib-dynamodb");
const { OAuth2Client } = require("google-auth-library");

const dynamoClient = new DynamoDBClient({});
const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);

// Environment variables
const TABLE_NAME = process.env.TABLE_NAME;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const ALLOWED_DOMAIN = "eastonboosters.org"; // Only allow this Google Workspace domain

// Google OAuth client
const oauthClient = new OAuth2Client(GOOGLE_CLIENT_ID);

/**
 * Verify Google ID token and check domain restriction
 */
async function verifyGoogleToken(idToken) {
  try {
    const ticket = await oauthClient.verifyIdToken({
      idToken: idToken,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    // Check if the user's email domain matches the allowed domain
    const email = payload.email;
    const domain = email.split('@')[1];

    if (domain !== ALLOWED_DOMAIN) {
      return {
        valid: false,
        error: `Access denied. Only ${ALLOWED_DOMAIN} accounts are allowed.`,
      };
    }

    // Check if email is verified
    if (!payload.email_verified) {
      return {
        valid: false,
        error: "Email not verified",
      };
    }

    return {
      valid: true,
      user: {
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
        sub: payload.sub,
      },
    };
  } catch (error) {
    console.error("Token verification error:", error);
    return {
      valid: false,
      error: "Invalid token",
    };
  }
}

/**
 * CORS headers for all responses
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://eastonboosters.org",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Credentials": "true",
};

/**
 * Lambda handler
 */
exports.handler = async (event) => {
  console.log("Event:", JSON.stringify(event, null, 2));

  // Handle OPTIONS request for CORS preflight
  if (event.httpMethod === "OPTIONS" || event.requestContext?.http?.method === "OPTIONS") {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: "",
    };
  }

  try {
    // Extract authorization token from headers
    const authHeader = event.headers?.Authorization || event.headers?.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: JSON.stringify({
          error: "Unauthorized",
          message: "Missing or invalid Authorization header"
        }),
      };
    }

    const idToken = authHeader.substring(7); // Remove "Bearer " prefix

    // Verify Google token
    const verification = await verifyGoogleToken(idToken);

    if (!verification.valid) {
      return {
        statusCode: 403,
        headers: corsHeaders,
        body: JSON.stringify({
          error: "Forbidden",
          message: verification.error
        }),
      };
    }

    console.log("Authenticated user:", verification.user.email);

    // Query parameters for pagination and filtering
    const queryParams = event.queryStringParameters || {};
    const limit = parseInt(queryParams.limit) || 50;
    const lastKey = queryParams.lastKey ? JSON.parse(decodeURIComponent(queryParams.lastKey)) : undefined;

    // Scan DynamoDB table for submissions
    const scanParams = {
      TableName: TABLE_NAME,
      Limit: limit,
    };

    if (lastKey) {
      scanParams.ExclusiveStartKey = lastKey;
    }

    const result = await dynamoDb.send(new ScanCommand(scanParams));

    // Sort by createdAt (most recent first)
    const sortedItems = (result.Items || []).sort((a, b) => {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    // Return results with pagination info
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        submissions: sortedItems,
        count: result.Count,
        lastEvaluatedKey: result.LastEvaluatedKey
          ? encodeURIComponent(JSON.stringify(result.LastEvaluatedKey))
          : null,
        user: verification.user, // Include user info for frontend
      }),
    };

  } catch (error) {
    console.error("Error:", error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: "Internal Server Error",
        message: error.message
      }),
    };
  }
};
