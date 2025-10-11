exports.handler = async (event) => {
  // Log the event for debugging
  console.log("Event received:", JSON.stringify(event, null, 2));

  const { TABLE_NAME, SES_EMAIL } = process.env;

  // Basic CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "https://eastonboosters.org",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
  };

  // Wrap everything in try-catch to catch ANY error
  try {
    // Lazy load AWS SDK to catch initialization errors
    let DynamoDBClient, DynamoDBDocumentClient, PutCommand, SESClient, SendEmailCommand;
    try {
      ({ DynamoDBClient } = require("@aws-sdk/client-dynamodb"));
      ({ DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb"));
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

    const { name, email, message } = data;

    if (!name || !email || !message) {
      return {
        statusCode: 400,
        headers: finalCorsHeaders,
        body: JSON.stringify({
          message: "Missing required fields: name, email, and message.",
        }),
      };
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
