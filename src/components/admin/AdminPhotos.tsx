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
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Chip,
} from "@mui/material";
import {
  CloudUpload,
  Delete,
  Refresh,
  Edit,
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
  category?: string;
  album?: string;
  caption?: string;
  location?: string;
  photographer?: string;
  dateTaken?: string;
  description?: string;
  showMetadata?: boolean;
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
  const [categories, setCategories] = useState<string[]>([]);
  const [albums, setAlbums] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<string>("uncategorized");
  const [uploadAlbum, setUploadAlbum] = useState<string>("default");
  const [newCategory, setNewCategory] = useState<string>("");
  const [newAlbum, setNewAlbum] = useState<string>("");
  const [photoMetadata, setPhotoMetadata] = useState({
    caption: "",
    location: "",
    photographer: "",
    dateTaken: "",
    description: "",
  });
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [photoToEdit, setPhotoToEdit] = useState<Photo | null>(null);
  const [editMetadata, setEditMetadata] = useState({
    caption: "",
    location: "",
    photographer: "",
    dateTaken: "",
    description: "",
    showMetadata: true,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPhotos();
    loadCategories();
    loadAlbums();
  }, [idToken]);

  useEffect(() => {
    loadPhotos();
  }, [selectedCategory, selectedAlbum]);

  const loadPhotos = async () => {
    setLoading(true);
    setError("");

    try {
      // Build query parameters for filtering
      const params = new URLSearchParams();
      if (selectedCategory !== "all") {
        params.append("category", selectedCategory);
      }
      if (selectedAlbum !== "all") {
        params.append("album", selectedAlbum);
      }

      const url = `${ADMIN_PHOTOS_API}${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(url, {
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
        category: photo.category || 'uncategorized',
        album: photo.album || 'default',
        caption: photo.caption,
        location: photo.location,
        photographer: photo.photographer,
        dateTaken: photo.dateTaken,
        description: photo.description,
        showMetadata: photo.showMetadata !== false,
      }));
      setPhotos(mappedPhotos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await fetch("https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/categories");
      if (response.ok) {
        const data = await response.json();
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const loadAlbums = async () => {
    try {
      const response = await fetch("https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/albums");
      if (response.ok) {
        const data = await response.json();
        setAlbums(data.albums || []);
      }
    } catch (err) {
      console.error("Failed to load albums:", err);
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

  const handleUploadClick = () => {
    setUploadDialogOpen(true);
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploadDialogOpen(false);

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
      // Use newCategory/newAlbum if creating new ones, otherwise use the selected values
      const finalCategory = uploadCategory === 'new' ? newCategory : uploadCategory;
      const finalAlbum = uploadAlbum === 'new' ? newAlbum : uploadAlbum;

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
          category: finalCategory || 'uncategorized',
          album: finalAlbum || 'default',
          metadata: photoMetadata,
        }),
      });

      if (!confirmResponse.ok) {
        const errorData = await confirmResponse.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `Failed to confirm upload: ${confirmResponse.status}`);
      }

      setUploadProgress(100);

      // Reload photos, categories, and albums
      await loadPhotos();
      await loadCategories();
      await loadAlbums();

      // Reset form state
      setUploadCategory('uncategorized');
      setUploadAlbum('default');
      setNewCategory('');
      setNewAlbum('');
      setPhotoMetadata({
        caption: "",
        location: "",
        photographer: "",
        dateTaken: "",
        description: "",
      });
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

  const handleEditClick = (photo: Photo) => {
    setPhotoToEdit(photo);
    setEditMetadata({
      caption: photo.caption || "",
      location: photo.location || "",
      photographer: photo.photographer || "",
      dateTaken: photo.dateTaken || "",
      description: photo.description || "",
      showMetadata: photo.showMetadata !== false,
    });
    setEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!photoToEdit) return;

    setError("");

    try {
      const response = await fetch(`${ADMIN_PHOTOS_API}/${photoToEdit.photoId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          metadata: editMetadata,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `Failed to update photo: ${response.status}`);
      }

      // Reload photos to get updated data
      await loadPhotos();
      setEditDialogOpen(false);
      setPhotoToEdit(null);
      setSelectedPhoto(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update photo. Please try again.");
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
          <Button
            variant="contained"
            startIcon={uploading ? <CircularProgress size={20} /> : <CloudUpload />}
            onClick={handleUploadClick}
            disabled={uploading || loading}
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </Button>
        </Box>
      </Box>

      {/* Filter Controls */}
      <Paper sx={{ mb: 3, p: 2 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={selectedCategory}
                label="Category"
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <MenuItem value="all">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth>
              <InputLabel>Album</InputLabel>
              <Select
                value={selectedAlbum}
                label="Album"
                onChange={(e) => setSelectedAlbum(e.target.value)}
              >
                <MenuItem value="all">All Albums</MenuItem>
                {albums.map((alb) => (
                  <MenuItem key={alb} value={alb}>
                    {alb}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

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
                <CardActions sx={{ justifyContent: "space-between", px: 2, flexDirection: "column", alignItems: "flex-start" }}>
                  <Box sx={{ width: "100%", mb: 1 }}>
                    <Typography variant="caption" display="block" noWrap sx={{ maxWidth: 150 }}>
                      {photo.fileName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {new Date(photo.uploadedAt).toLocaleDateString()}
                    </Typography>
                    <Box sx={{ mt: 0.5, display: "flex", gap: 0.5, flexWrap: "wrap" }}>
                      <Chip label={photo.category || 'uncategorized'} size="small" color="primary" variant="outlined" />
                      <Chip label={photo.album || 'default'} size="small" color="secondary" variant="outlined" />
                    </Box>
                  </Box>
                  <Box sx={{ width: "100%", display: "flex", justifyContent: "flex-end" }}>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDeleteClick(photo)}
                    >
                      <Delete />
                    </IconButton>
                  </Box>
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
                {selectedPhoto.caption && (
                  <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                    Caption: {selectedPhoto.caption}
                  </Typography>
                )}
                {selectedPhoto.location && (
                  <Typography variant="body2" color="text.secondary">
                    Location: {selectedPhoto.location}
                  </Typography>
                )}
                {selectedPhoto.photographer && (
                  <Typography variant="body2" color="text.secondary">
                    Photographer: {selectedPhoto.photographer}
                  </Typography>
                )}
                {selectedPhoto.dateTaken && (
                  <Typography variant="body2" color="text.secondary">
                    Date Taken: {new Date(selectedPhoto.dateTaken).toLocaleDateString()}
                  </Typography>
                )}
                {selectedPhoto.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Description: {selectedPhoto.description}
                  </Typography>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedPhoto(null)}>Close</Button>
              <Button
                onClick={() => handleEditClick(selectedPhoto)}
                variant="contained"
                startIcon={<Edit />}
              >
                Edit Metadata
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Upload Dialog */}
      <Dialog
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Upload Photo</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Category</InputLabel>
              <Select
                value={uploadCategory}
                label="Category"
                onChange={(e) => {
                  setUploadCategory(e.target.value);
                  if (e.target.value !== 'new') {
                    setNewCategory('');
                  }
                }}
              >
                <MenuItem value="uncategorized">Uncategorized</MenuItem>
                {categories.filter(c => c !== 'uncategorized').map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
                <MenuItem value="new">+ Create New Category</MenuItem>
              </Select>
            </FormControl>

            {uploadCategory === 'new' && (
              <TextField
                fullWidth
                label="New Category Name"
                value={newCategory}
                onChange={(e) => {
                  setNewCategory(e.target.value);
                }}
                sx={{ mb: 2 }}
              />
            )}

            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Album</InputLabel>
              <Select
                value={uploadAlbum}
                label="Album"
                onChange={(e) => {
                  setUploadAlbum(e.target.value);
                  if (e.target.value !== 'new') {
                    setNewAlbum('');
                  }
                }}
              >
                <MenuItem value="default">Default</MenuItem>
                {albums.filter(a => a !== 'default').map((alb) => (
                  <MenuItem key={alb} value={alb}>
                    {alb}
                  </MenuItem>
                ))}
                <MenuItem value="new">+ Create New Album</MenuItem>
              </Select>
            </FormControl>

            {uploadAlbum === 'new' && (
              <TextField
                fullWidth
                label="New Album Name"
                value={newAlbum}
                onChange={(e) => {
                  setNewAlbum(e.target.value);
                }}
                sx={{ mb: 2 }}
              />
            )}

            <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
              Photo Information (Optional)
            </Typography>

            <TextField
              fullWidth
              label="Caption"
              value={photoMetadata.caption}
              onChange={(e) => setPhotoMetadata({ ...photoMetadata, caption: e.target.value })}
              multiline
              rows={2}
              helperText={`${photoMetadata.caption.length}/500 characters`}
              inputProps={{ maxLength: 500 }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Location"
              value={photoMetadata.location}
              onChange={(e) => setPhotoMetadata({ ...photoMetadata, location: e.target.value })}
              placeholder="e.g., Easton High School Stadium"
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Photographer"
              value={photoMetadata.photographer}
              onChange={(e) => setPhotoMetadata({ ...photoMetadata, photographer: e.target.value })}
              placeholder="e.g., John Doe"
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Date Taken"
              type="date"
              value={photoMetadata.dateTaken}
              onChange={(e) => setPhotoMetadata({ ...photoMetadata, dateTaken: e.target.value })}
              InputLabelProps={{ shrink: true }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Description"
              value={photoMetadata.description}
              onChange={(e) => setPhotoMetadata({ ...photoMetadata, description: e.target.value })}
              multiline
              rows={3}
              placeholder="Additional details about the photo"
              sx={{ mb: 2 }}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={() => fileInputRef.current?.click()}
            variant="contained"
            disabled={
              !uploadCategory ||
              !uploadAlbum ||
              (uploadCategory === 'new' && !newCategory.trim()) ||
              (uploadAlbum === 'new' && !newAlbum.trim())
            }
          >
            Select File
          </Button>
        </DialogActions>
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

      {/* Edit Metadata Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit Photo Metadata</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="Caption"
              value={editMetadata.caption}
              onChange={(e) => setEditMetadata({ ...editMetadata, caption: e.target.value })}
              multiline
              rows={2}
              helperText={`${editMetadata.caption.length}/500 characters`}
              inputProps={{ maxLength: 500 }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Location"
              value={editMetadata.location}
              onChange={(e) => setEditMetadata({ ...editMetadata, location: e.target.value })}
              placeholder="e.g., Easton High School Stadium"
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Photographer"
              value={editMetadata.photographer}
              onChange={(e) => setEditMetadata({ ...editMetadata, photographer: e.target.value })}
              placeholder="e.g., John Doe"
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Date Taken"
              type="date"
              value={editMetadata.dateTaken}
              onChange={(e) => setEditMetadata({ ...editMetadata, dateTaken: e.target.value })}
              InputLabelProps={{ shrink: true }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Description"
              value={editMetadata.description}
              onChange={(e) => setEditMetadata({ ...editMetadata, description: e.target.value })}
              multiline
              rows={3}
              placeholder="Additional details about the photo"
              sx={{ mb: 2 }}
            />

            <FormControl fullWidth sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <input
                  type="checkbox"
                  checked={editMetadata.showMetadata}
                  onChange={(e) => setEditMetadata({ ...editMetadata, showMetadata: e.target.checked })}
                  id="showMetadata"
                />
                <label htmlFor="showMetadata" style={{ cursor: "pointer" }}>
                  <Typography variant="body2">
                    Display metadata in public gallery
                  </Typography>
                </label>
              </Box>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleEditSave} variant="contained" color="primary">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPhotos;
