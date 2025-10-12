import React, { useState, useEffect, useRef } from "react";
import {
  Paper,
  Box,
  Button,
  Alert,
  CircularProgress,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardActions,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
} from "@mui/material";
import {
  CloudUpload,
  Delete,
  Refresh,
} from "@mui/icons-material";

const ADMIN_PHOTOS_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/admin/photos";

interface Photo {
  photoId: string;
  fileName: string;
  uploadedAt: string;
  uploadedBy: string;
  fileSize: number;
  contentType: string;
  url: string;
}

interface Props {
  idToken: string;
}

const AdminPhotos: React.FC<Props> = ({ idToken }) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<Photo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPhotos();
  }, [idToken]);

  const loadPhotos = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(ADMIN_PHOTOS_API, {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("Access denied. Only eastonboosters.org accounts are allowed.");
        }
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      // Map 'id' from backend to 'photoId' for frontend, and 'cloudFrontUrl' to 'url'
      const mappedPhotos = (data.photos || []).map((photo: any) => ({
        photoId: photo.id,
        fileName: photo.fileName,
        uploadedAt: photo.uploadedAt,
        uploadedBy: photo.uploadedBy,
        fileSize: photo.fileSize,
        contentType: photo.contentType || 'image/jpeg',
        url: photo.cloudFrontUrl,
      }));
      setPhotos(mappedPhotos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resizeImage = (file: File, maxWidth: number, maxHeight: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Calculate new dimensions
          if (width > height) {
            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Failed to create blob"));
              }
            },
            file.type,
            0.9
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    // Validate file size (10MB max before resizing)
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10MB");
      return;
    }

    setUploading(true);
    setError("");
    setUploadProgress(10);

    try {
      // Resize image
      setUploadProgress(20);
      const resizedBlob = await resizeImage(file, 1920, 1080);
      setUploadProgress(30);

      // Request presigned URL
      const uploadResponse = await fetch(`${ADMIN_PHOTOS_API}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,  // Changed from contentType to fileType
        }),
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `Failed to get upload URL: ${uploadResponse.status}`);
      }

      const { uploadUrl, photoId, key } = await uploadResponse.json();
      setUploadProgress(50);

      // Upload to S3
      const s3Response = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: resizedBlob,
      });

      if (!s3Response.ok) {
        throw new Error(`Failed to upload file: ${s3Response.status}`);
      }

      setUploadProgress(80);

      // Confirm upload with metadata
      const confirmResponse = await fetch(`${ADMIN_PHOTOS_API}/confirm`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          photoId,
          key,  // Add the key field
          fileName: file.name,
          fileSize: resizedBlob.size,
        }),
      });

      if (!confirmResponse.ok) {
        const errorData = await confirmResponse.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `Failed to confirm upload: ${confirmResponse.status}`);
      }

      setUploadProgress(100);

      // Reload photos
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload photo. Please try again.");
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDeleteClick = (photo: Photo) => {
    setPhotoToDelete(photo);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!photoToDelete) return;

    setError("");

    try {
      const response = await fetch(`${ADMIN_PHOTOS_API}/${photoToDelete.photoId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to delete photo: ${response.status}`);
      }

      // Reload photos
      await loadPhotos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete photo. Please try again.");
    } finally {
      setDeleteDialogOpen(false);
      setPhotoToDelete(null);
    }
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Typography variant="h5">Photo Gallery Management</Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadPhotos}
            disabled={loading || uploading}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileSelect}
          />
          <Button
            variant="contained"
            startIcon={uploading ? <CircularProgress size={20} /> : <CloudUpload />}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || loading}
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {uploading && (
        <Paper sx={{ mb: 3, p: 2 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            Uploading and processing image...
          </Typography>
          <LinearProgress variant="determinate" value={uploadProgress} />
        </Paper>
      )}

      <Paper sx={{ mb: 3, p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          <strong>Upload Guidelines:</strong> Images will be automatically resized to a maximum of
          1920x1080 pixels while maintaining aspect ratio. Supported formats: JPG, PNG, GIF.
          Maximum file size: 10MB.
        </Typography>
      </Paper>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress />
        </Box>
      ) : photos.length === 0 ? (
        <Paper sx={{ p: 5, textAlign: "center" }}>
          <Typography variant="body1" color="text.secondary">
            No photos uploaded yet. Click "Upload Photo" to get started.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {photos.map((photo) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={photo.photoId}>
              <Card>
                <CardMedia
                  component="img"
                  height="200"
                  image={photo.url}
                  alt={photo.fileName}
                  sx={{ objectFit: "cover", cursor: "pointer" }}
                  onClick={() => setSelectedPhoto(photo)}
                />
                <CardActions sx={{ justifyContent: "space-between", px: 2 }}>
                  <Box>
                    <Typography variant="caption" display="block" noWrap sx={{ maxWidth: 150 }}>
                      {photo.fileName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {new Date(photo.uploadedAt).toLocaleDateString()}
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDeleteClick(photo)}
                  >
                    <Delete />
                  </IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Box sx={{ mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Total photos: {photos.length}
        </Typography>
      </Box>

      {/* Photo Preview Dialog */}
      <Dialog
        open={selectedPhoto !== null}
        onClose={() => setSelectedPhoto(null)}
        maxWidth="lg"
        fullWidth
      >
        {selectedPhoto && (
          <>
            <DialogTitle>{selectedPhoto.fileName}</DialogTitle>
            <DialogContent>
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.fileName}
                style={{ width: "100%", height: "auto" }}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Uploaded: {new Date(selectedPhoto.uploadedAt).toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Uploaded by: {selectedPhoto.uploadedBy}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Size: {(selectedPhoto.fileSize / 1024).toFixed(2)} KB
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedPhoto(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Delete Photo</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{photoToDelete?.fileName}"? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPhotos;
