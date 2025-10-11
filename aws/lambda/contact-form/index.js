// Input sanitization helper
function sanitizeInput(input, maxLength = 1000) {
  if (!input || typeof input !== 'string') return '';
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/[\r\n]+/g, ' '); // Replace newlines to prevent injection
}

// Email validation helper
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254; // RFC 5321
}

exports.handler = async (event) => {
  // Log sanitized event (without sensitive body data)
  const sanitizedEvent = {
    httpMethod: event.httpMethod,
    headers: {
      origin: event.headers?.origin,
      'content-type': event.headers?.['content-type'],
    },
  };
  console.log("Event received:", JSON.stringify(sanitizedEvent, null, 2));

  const { TABLE_NAME, RATE_LIMIT_TABLE_NAME, SES_EMAIL, MONTHLY_EMAIL_LIMIT, RECAPTCHA_SECRET_KEY } = process.env;

  // Basic CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "https://eastonboosters.org",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
  };

  // Wrap everything in try-catch to catch ANY error
  try {
    // Lazy load AWS SDK to catch initialization errors
    let DynamoDBClient, DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, SESClient, SendEmailCommand;
    try {
      ({ DynamoDBClient } = require("@aws-sdk/client-dynamodb"));
      ({ DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb"));
      ({ SESClient, SendEmailCommand } = require("@aws-sdk/client-ses"));
    } catch (sdkError) {
      console.error("Error loading AWS SDK:", sdkError);
      return {
        statusCode: 500,
        headers: corsHeaders,
        body: JSON.stringify({
          message: "SDK initialization error",
          error: sdkError.message,
        }),
      };
    }

    // CORS headers for all responses
    // Accept both www and non-www versions
    const allowedOrigins = [
      "https://eastonboosters.org",
      "https://www.eastonboosters.org",
    ];
    const origin = event.headers?.origin || event.headers?.Origin || "";
    const corsOrigin = allowedOrigins.includes(origin)
      ? origin
      : "https://eastonboosters.org";

    const finalCorsHeaders = {
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
    };

    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        headers: { ...finalCorsHeaders, Allow: "POST" },
        body: JSON.stringify({ message: "Method Not Allowed" }),
      };
    }

    let data;
    try {
      data = JSON.parse(event.body);
    } catch (error) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({ message: "Invalid JSON format in request body." }),
      };
    }

    const { name, email, message, recaptchaToken } = data;

    // Validate required fields
    if (!name || !email || !message) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "Missing required fields: name, email, and message.",
        }),
      };
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "Invalid email format.",
        }),
      };
    }

    // Sanitize inputs
    const sanitizedName = sanitizeInput(name, 100);
    const sanitizedEmail = sanitizeInput(email, 254);
    const sanitizedMessage = sanitizeInput(message, 5000);

    // Check sanitized inputs are not empty
    if (!sanitizedName || !sanitizedEmail || !sanitizedMessage) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "Invalid input data.",
        }),
      };
    }

    // Verify reCAPTCHA token if provided
    if (RECAPTCHA_SECRET_KEY && recaptchaToken) {
      try {
        const recaptchaResponse = await fetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `secret=${RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
        });
        const recaptchaResult = await recaptchaResponse.json();

        if (!recaptchaResult.success || recaptchaResult.score < 0.5) {
          console.log("reCAPTCHA verification failed:", recaptchaResult);
          return {
            statusCode: 400,
            headers: finalCorsHeaders,
            body: JSON.stringify({
              message: "reCAPTCHA verification failed. Please try again.",
            }),
          };
        }
      } catch (recaptchaError) {
        console.error("reCAPTCHA verification error:", recaptchaError);
        // Continue without reCAPTCHA verification if it fails
      }
    }

    // Check rate limit
    const currentMonth = new Date().toISOString().slice(0, 7); // Format: "2025-10"

    try {
      const dynamoClient = new DynamoDBClient({});
      const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);

      // Get current month's email count
      const getRateLimitResult = await dynamoDb.send(new GetCommand({
        TableName: RATE_LIMIT_TABLE_NAME,
        Key: { monthYear: currentMonth },
      }));

      const currentCount = getRateLimitResult.Item?.emailCount || 0;
      const limit = parseInt(MONTHLY_EMAIL_LIMIT || "3000", 10);

      if (currentCount >= limit) {
        return {
          statusCode: 429,
          headers: finalCorsHeaders,
          body: JSON.stringify({
            message: "Monthly email limit reached. Please try again next month.",
          }),
        };
      }
    } catch (rateLimitError) {
      console.error("Rate limit check error:", rateLimitError);
      // Continue if rate limit check fails (fail open)
    }

    // Calculate expiration time (90 days from now) for GDPR compliance
    const now = new Date();
    const expiresAt = Math.floor(now.getTime() / 1000) + (90 * 24 * 60 * 60); // Unix timestamp + 90 days

    const dynamoParams = {
      TableName: TABLE_NAME,
      Item: {
        id: new Date().toISOString(),
        name: sanitizedName,
        email: sanitizedEmail,
        message: sanitizedMessage,
        createdAt: new Date().toISOString(),
        expiresAt: expiresAt,  // TTL attribute for auto-deletion
      },
    };

    const sesParams = {
      Destination: {
        ToAddresses: [SES_EMAIL],
      },
      Message: {
        Body: {
          Text: {
            Data: `You have a new contact form submission:\n\nName: ${sanitizedName}\nEmail: ${sanitizedEmail}\nMessage: ${sanitizedMessage}`,
          },
        },
        Subject: {
          Data: "New Contact Form Submission from Easton Boosters Website",
        },
      },
      Source: SES_EMAIL,
    };

    try {
      // Initialize clients
      const dynamoClient = new DynamoDBClient({});
      const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);
      const ses = new SESClient({});

      await dynamoDb.send(new PutCommand(dynamoParams));
      await ses.send(new SendEmailCommand(sesParams));

      // Increment rate limit counter
      try {
        await dynamoDb.send(new UpdateCommand({
          TableName: RATE_LIMIT_TABLE_NAME,
          Key: { monthYear: currentMonth },
          UpdateExpression: "SET emailCount = if_not_exists(emailCount, :zero) + :inc, lastUpdated = :now",
          ExpressionAttributeValues: {
            ":inc": 1,
            ":zero": 0,
            ":now": new Date().toISOString(),
          },
        }));
      } catch (updateError) {
        console.error("Failed to update rate limit counter:", updateError);
        // Don't fail the request if counter update fails
      }

      return {
        statusCode: 200,
        headers: finalCorsHeaders,
        body: JSON.stringify({ message: "Submission successful!" }),
      };
    } catch (error) {
      console.error("Error processing submission:", error);

      // Only return generic error message (don't expose internal details)
      return {
        statusCode: 500,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "An internal error occurred. Please try again later.",
        }),
      };
    }
  } catch (topLevelError) {
    // Catch any error that wasn't caught by inner try-catch blocks
    console.error("Top-level error:", topLevelError);

    // Only return generic error message (don't expose internal details)
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        message: "An unexpected error occurred. Please try again later.",
      }),
    };
  }
};
