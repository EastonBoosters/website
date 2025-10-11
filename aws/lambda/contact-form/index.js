exports.handler = async (event) => {
  // Log the event for debugging
  console.log("Event received:", JSON.stringify(event, null, 2));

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

    if (!name || !email || !message) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "Missing required fields: name, email, and message.",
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

    const dynamoParams = {
      TableName: TABLE_NAME,
      Item: {
        id: new Date().toISOString(),
        name,
        email,
        message,
        createdAt: new Date().toISOString(),
      },
    };

    const sesParams = {
      Destination: {
        ToAddresses: [SES_EMAIL],
      },
      Message: {
        Body: {
          Text: {
            Data: `You have a new contact form submission:\n\nName: ${name}\nEmail: ${email}\nMessage: ${message}`,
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
      return {
        statusCode: 500,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "An internal error occurred. Please try again later.",
          error: error.message,
          errorType: error.name,
          debug: process.env.NODE_ENV === "development" ? error.stack : undefined,
        }),
      };
    }
  } catch (topLevelError) {
    // Catch any error that wasn't caught by inner try-catch blocks
    console.error("Top-level error:", topLevelError);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        message: "Top-level error occurred",
        error: topLevelError.message,
        errorType: topLevelError.name,
        stack: topLevelError.stack,
      }),
    };
  }
};
