import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, ScanCommand, DeleteCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";

const dynamoClient = new DynamoDBClient({});
const dynamoDb = DynamoDBDocumentClient.from(dynamoClient);
const s3Client = new S3Client({});

// Environment variables
const PHOTOS_TABLE = process.env.PHOTOS_TABLE;
const PHOTOS_BUCKET = process.env.PHOTOS_BUCKET;
const CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const ALLOWED_DOMAIN = "eastonboosters.org";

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
 * CORS headers
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://eastonboosters.org",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Credentials": "true",
};

/**
 * Generate presigned URL for photo upload
 */
async function generateUploadUrl(fileName, fileType, user) {
  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(fileType.toLowerCase())) {
    throw new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
  }

  // Generate unique file key
  const fileExtension = fileType.split('/')[1];
  const photoId = crypto.randomUUID();
  const key = `photos/${photoId}.${fileExtension}`;

  // Generate presigned URL (expires in 5 minutes)
  const command = new PutObjectCommand({
    Bucket: PHOTOS_BUCKET,
    Key: key,
    ContentType: fileType,
    Metadata: {
      uploadedBy: user.email,
      originalName: fileName,
    },
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });

  return {
    uploadUrl,
    photoId,
    key,
  };
}

/**
 * Save photo metadata to DynamoDB
 */
async function savePhotoMetadata(photoId, key, fileName, fileSize, user, category = 'uncategorized', album = 'default', metadata = {}) {
  const now = new Date().toISOString();

  const item = {
    id: photoId,
    key: key,
    fileName: fileName,
    fileSize: fileSize,
    uploadedBy: user.email,
    uploadedAt: now,
    category: category || 'uncategorized',
    album: album || 'default',
    cloudFrontUrl: `https://${CLOUDFRONT_DOMAIN}/${key}`,
    // Additional metadata fields
    dateTaken: metadata.dateTaken || null,
    location: metadata.location || null,
    photographer: metadata.photographer || null,
    caption: metadata.caption || null,
    description: metadata.description || null,
    showMetadata: metadata.showMetadata !== false, // Default to true
  };

  await dynamoDb.send(new PutCommand({
    TableName: PHOTOS_TABLE,
    Item: item,
  }));

  return item;
}

/**
 * List all photos
 */
async function listPhotos() {
  const result = await dynamoDb.send(new ScanCommand({
    TableName: PHOTOS_TABLE,
  }));

  // Sort by upload date (most recent first)
  const photos = (result.Items || []).sort((a, b) => {
    return new Date(b.uploadedAt) - new Date(a.uploadedAt);
  });

  return photos;
}

/**
 * List photos by category
 */
async function listPhotosByCategory(category) {
  const result = await dynamoDb.send(new QueryCommand({
    TableName: PHOTOS_TABLE,
    IndexName: 'category-uploadedAt-index',
    KeyConditionExpression: 'category = :category',
    ExpressionAttributeValues: {
      ':category': category,
    },
    ScanIndexForward: false, // Sort by uploadedAt descending (most recent first)
  }));

  return result.Items || [];
}

/**
 * List photos by album
 */
async function listPhotosByAlbum(album) {
  const result = await dynamoDb.send(new QueryCommand({
    TableName: PHOTOS_TABLE,
    IndexName: 'album-uploadedAt-index',
    KeyConditionExpression: 'album = :album',
    ExpressionAttributeValues: {
      ':album': album,
    },
    ScanIndexForward: false, // Sort by uploadedAt descending (most recent first)
  }));

  return result.Items || [];
}

/**
 * Get all unique categories
 */
async function getCategories() {
  const photos = await listPhotos();
  const categories = [...new Set(photos.map(p => p.category || 'uncategorized'))];
  return categories.sort();
}

/**
 * Get all unique albums
 */
async function getAlbums() {
  const photos = await listPhotos();
  const albums = [...new Set(photos.map(p => p.album || 'default'))];
  return albums.sort();
}

/**
 * Delete photo
 */
async function deletePhoto(photoId, user) {
  // Get photo metadata
  const photos = await listPhotos();
  const photo = photos.find(p => p.id === photoId);

  if (!photo) {
    throw new Error('Photo not found');
  }

  // Delete from S3
  await s3Client.send(new DeleteObjectCommand({
    Bucket: PHOTOS_BUCKET,
    Key: photo.key,
  }));

  // Delete from DynamoDB
  await dynamoDb.send(new DeleteCommand({
    TableName: PHOTOS_TABLE,
    Key: { id: photoId },
  }));

  console.log(`Photo ${photoId} deleted by ${user.email}`);

  return { success: true };
}

/**
 * Lambda handler
 */
export const handler = async (event) => {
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
    // Route based on HTTP method and path
    const path = event.path || event.requestContext?.resourcePath;
    const method = event.httpMethod;

    // Public endpoint: GET /photos (no auth required)
    if (method === "GET" && (path === "/photos" || path === "/prod/photos")) {
      const queryParams = event.queryStringParameters || {};
      const { category, album } = queryParams;

      let photos;
      if (category) {
        photos = await listPhotosByCategory(category);
      } else if (album) {
        photos = await listPhotosByAlbum(album);
      } else {
        photos = await listPhotos();
      }

      return {
        statusCode: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "GET,OPTIONS",
        },
        body: JSON.stringify({ photos }),
      };
    }

    // Public endpoint: GET /categories (no auth required)
    if (method === "GET" && (path === "/categories" || path === "/prod/categories")) {
      const categories = await getCategories();
      return {
        statusCode: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "GET,OPTIONS",
        },
        body: JSON.stringify({ categories }),
      };
    }

    // Public endpoint: GET /albums (no auth required)
    if (method === "GET" && (path === "/albums" || path === "/prod/albums")) {
      const albums = await getAlbums();
      return {
        statusCode: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "GET,OPTIONS",
        },
        body: JSON.stringify({ albums }),
      };
    }

    // All other endpoints require authentication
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

    const user = verification.user;

    // POST /admin/photos/upload - Generate presigned URL
    if (method === "POST" && path.includes("/upload")) {
      const body = JSON.parse(event.body || "{}");
      const { fileName, fileType, fileSize } = body;

      if (!fileName || !fileType) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "fileName and fileType are required" }),
        };
      }

      // Validate file size (max 10MB)
      if (fileSize && fileSize > 10 * 1024 * 1024) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "File size exceeds 10MB limit" }),
        };
      }

      const result = await generateUploadUrl(fileName, fileType, user);

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify(result),
      };
    }

    // POST /admin/photos/confirm - Save metadata after upload
    if (method === "POST" && path.includes("/confirm")) {
      const body = JSON.parse(event.body || "{}");
      const { photoId, key, fileName, fileSize, category, album, metadata } = body;

      if (!photoId || !key || !fileName) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "photoId, key, and fileName are required" }),
        };
      }

      // Validate caption length if provided
      if (metadata?.caption && metadata.caption.length > 500) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Caption must be 500 characters or less" }),
        };
      }

      const photo = await savePhotoMetadata(photoId, key, fileName, fileSize, user, category, album, metadata);

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: true, photo }),
      };
    }

    // GET /admin/photos OR /photos - List all photos (with optional filtering)
    if (method === "GET") {
      const queryParams = event.queryStringParameters || {};
      const { category, album } = queryParams;

      let photos;
      if (category) {
        photos = await listPhotosByCategory(category);
      } else if (album) {
        photos = await listPhotosByAlbum(album);
      } else {
        photos = await listPhotos();
      }

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ photos }),
      };
    }

    // PUT /admin/photos/{photoId} - Update photo metadata
    if (method === "PUT") {
      const photoId = event.pathParameters?.photoId;
      const body = JSON.parse(event.body || "{}");
      const { metadata } = body;

      if (!photoId) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "photoId is required" }),
        };
      }

      // Validate caption length if provided
      if (metadata?.caption && metadata.caption.length > 500) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Caption must be 500 characters or less" }),
        };
      }

      // Get existing photo
      const photos = await listPhotos();
      const existingPhoto = photos.find(p => p.id === photoId);

      if (!existingPhoto) {
        return {
          statusCode: 404,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Photo not found" }),
        };
      }

      // Update photo metadata
      const updatedPhoto = {
        ...existingPhoto,
        dateTaken: metadata?.dateTaken !== undefined ? metadata.dateTaken : existingPhoto.dateTaken,
        location: metadata?.location !== undefined ? metadata.location : existingPhoto.location,
        photographer: metadata?.photographer !== undefined ? metadata.photographer : existingPhoto.photographer,
        caption: metadata?.caption !== undefined ? metadata.caption : existingPhoto.caption,
        description: metadata?.description !== undefined ? metadata.description : existingPhoto.description,
        showMetadata: metadata?.showMetadata !== undefined ? metadata.showMetadata : existingPhoto.showMetadata,
      };

      await dynamoDb.send(new PutCommand({
        TableName: PHOTOS_TABLE,
        Item: updatedPhoto,
      }));

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: true, photo: updatedPhoto }),
      };
    }

    // DELETE /admin/photos/{photoId} - Delete photo
    if (method === "DELETE") {
      const photoId = event.pathParameters?.photoId;

      if (!photoId) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "photoId is required" }),
        };
      }

      await deletePhoto(photoId, user);

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({ success: true }),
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
