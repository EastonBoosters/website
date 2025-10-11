const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { OAuth2Client } = require("google-auth-library");

const dynamoClient = new DynamoDBClient({});
const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);

// Environment variables
const CONTENT_TABLE = process.env.CONTENT_TABLE;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const ALLOWED_DOMAIN = "eastonboosters.org";

const oauthClient = new OAuth2Client(GOOGLE_CLIENT_ID);

/**
 * Verify Google ID token
 */
async function verifyGoogleToken(idToken) {
  try {
    const ticket = await oauthClient.verifyIdToken({
      idToken: idToken,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = payload.email;
    const domain = email.split('@')[1];

    if (domain !== ALLOWED_DOMAIN) {
      return {
        valid: false,
        error: `Access denied. Only ${ALLOWED_DOMAIN} accounts are allowed.`,
      };
    }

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
 * CORS headers
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://eastonboosters.org",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
  "Access-Control-Allow-Credentials": "true",
};

/**
 * Get About page content
 */
async function getAboutContent() {
  try {
    const result = await dynamoDb.send(new GetCommand({
      TableName: CONTENT_TABLE,
      Key: { id: "about-page" },
    }));

    if (result.Item) {
      return result.Item.content;
    }

    // Return default content if not found
    return {
      missionStatement: "The Easton Boosters are dedicated to supporting the students and programs of Easton Jr/Sr High School. Our mission is to foster a community of support for academic, athletic, and extracurricular activities, ensuring every student has the opportunity to succeed.",
      boardMembers: [
        {
          name: "Ryan Bugbee",
          role: "President",
          bio: "The President role is the main leadership role in the boosters, if you see Ryan at the Easton high school or Junior High School Soccer or Basketball games feel free to ask him about the boosters!",
        },
        {
          name: "Nicole King",
          role: "Vice President",
          bio: "The Vice President is our second leadership position. Nicole is often at both Soccer and Basketball games cheering on the Bears.",
        },
        {
          name: "Jillian Cote",
          role: "Secretary",
          bio: "The Secretary keeps the boosters organized and moving forward. Jillian is also often at the High School Soccer and BasketBall games.",
        },
        {
          name: "Kathy Gundy",
          role: "Treasurer",
          bio: "The treasurer keeps track of all of our expenses and net assets. Kathy is also normally seen at both High School and Jr High soccer games and coaching the Cheerleaders at Basketball and other events.",
        },
      ],
    };
  } catch (error) {
    console.error("Error getting content:", error);
    throw error;
  }
}

/**
 * Update About page content
 */
async function updateAboutContent(content, user) {
  const now = new Date().toISOString();

  await dynamoDb.send(new PutCommand({
    TableName: CONTENT_TABLE,
    Item: {
      id: "about-page",
      content: content,
      lastUpdatedBy: user.email,
      lastUpdatedAt: now,
    },
  }));

  console.log(`About content updated by ${user.email}`);

  return { success: true, content };
}

/**
 * Lambda handler
 */
exports.handler = async (event) {
  console.log("Event:", JSON.stringify(event, null, 2));

  // Handle OPTIONS for CORS
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: "",
    };
  }

  try {
    const method = event.httpMethod;
    const path = event.path || event.requestContext?.resourcePath;

    // GET /content/about - Public endpoint (no auth required)
    if (method === "GET" && path.includes("/content/about")) {
      const content = await getAboutContent();

      return {
        statusCode: 200,
        headers: {
          ...corsHeaders,
          "Access-Control-Allow-Origin": "*", // Allow public access
        },
        body: JSON.stringify({ content }),
      };
    }

    // PUT /admin/content/about - Requires authentication
    if (method === "PUT" && path.includes("/admin/content/about")) {
      // Verify authentication
      const authHeader = event.headers?.Authorization || event.headers?.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return {
          statusCode: 401,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Unauthorized" }),
        };
      }

      const idToken = authHeader.substring(7);
      const verification = await verifyGoogleToken(idToken);

      if (!verification.valid) {
        return {
          statusCode: 403,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Forbidden", message: verification.error }),
        };
      }

      const body = JSON.parse(event.body || "{}");
      const { content } = body;

      if (!content) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "content is required" }),
        };
      }

      // Validate content structure
      if (!content.missionStatement || !Array.isArray(content.boardMembers)) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({
            error: "Invalid content structure. Must include missionStatement and boardMembers array",
          }),
        };
      }

      const result = await updateAboutContent(content, verification.user);

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify(result),
      };
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: "Not found" }),
    };

  } catch (error) {
    console.error("Error:", error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        error: "Internal Server Error",
        message: error.message,
      }),
    };
  }
};
