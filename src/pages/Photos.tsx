import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Paper,
  Box,
  ImageList,
  ImageListItem,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Alert,
  Dialog,
  DialogContent,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from "@mui/material";
import { Close, NavigateBefore, NavigateNext } from "@mui/icons-material";

const PHOTOS_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/photos";

interface Photo {
  photoId: string;
  fileName: string;
  uploadedAt: string;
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

const Photos: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [albums, setAlbums] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");

  useEffect(() => {
    loadPhotos();
    loadCategories();
    loadAlbums();
  }, []);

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

      const url = `${PHOTOS_API}${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to load photos: ${response.status}`);
      }

      const data = await response.json();
      // Map 'id' from backend to 'photoId' for frontend, and 'cloudFrontUrl' to 'url'
      const mappedPhotos = (data.photos || []).map((photo: any) => ({
        photoId: photo.id,
        fileName: photo.fileName,
        uploadedAt: photo.uploadedAt,
        url: photo.cloudFrontUrl,
        category: photo.category || 'uncategorized',
        album: photo.album || 'default',
        caption: photo.caption,
        location: photo.location,
        photographer: photo.photographer,
        dateTaken: photo.dateTaken,
        description: photo.description,
        showMetadata: photo.showMetadata !== false, // Default to true
      }));
      setPhotos(mappedPhotos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos. Please try again later.");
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

  const handlePhotoClick = (index: number) => {
    setSelectedPhotoIndex(index);
  };

  const handleClose = () => {
    setSelectedPhotoIndex(null);
  };

  const handlePrevious = () => {
    if (selectedPhotoIndex !== null && selectedPhotoIndex > 0) {
      setSelectedPhotoIndex(selectedPhotoIndex - 1);
    }
  };

  const handleNext = () => {
    if (selectedPhotoIndex !== null && selectedPhotoIndex < photos.length - 1) {
      setSelectedPhotoIndex(selectedPhotoIndex + 1);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      handleClose();
    } else if (event.key === "ArrowLeft") {
      handlePrevious();
    } else if (event.key === "ArrowRight") {
      handleNext();
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Photos
        </Typography>

        {/* Filter Controls */}
        <Paper sx={{ p: 2, mb: 2 }}>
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

        <Paper sx={{ p: 2 }}>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : photos.length === 0 ? (
            <Box sx={{ p: 5, textAlign: "center" }}>
              <Typography variant="body1" color="text.secondary">
                No photos available yet. Check back soon!
              </Typography>
            </Box>
          ) : (
            <ImageList variant="masonry" cols={isMobile ? 1 : 3} gap={8}>
              {photos.map((photo, index) => (
                <ImageListItem
                  key={photo.photoId}
                  sx={{ cursor: "pointer" }}
                  onClick={() => handlePhotoClick(index)}
                >
                  <img
                    src={photo.url}
                    alt={photo.fileName}
                    loading="lazy"
                    style={{
                      borderRadius: "4px",
                      transition: "transform 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "scale(1.02)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                  />
                </ImageListItem>
              ))}
            </ImageList>
          )}
        </Paper>
      </Box>

      {/* Lightbox Dialog */}
      <Dialog
        open={selectedPhotoIndex !== null}
        onClose={handleClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: "rgba(0, 0, 0, 0.9)",
            boxShadow: "none",
          },
        }}
        onKeyDown={handleKeyDown}
      >
        <DialogContent
          sx={{
            position: "relative",
            p: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "80vh",
          }}
        >
          {selectedPhotoIndex !== null && photos[selectedPhotoIndex] && (
            <>
              <IconButton
                onClick={handleClose}
                sx={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  color: "white",
                  bgcolor: "rgba(0, 0, 0, 0.5)",
                  "&:hover": { bgcolor: "rgba(0, 0, 0, 0.7)" },
                  zIndex: 1,
                }}
              >
                <Close />
              </IconButton>

              {selectedPhotoIndex > 0 && (
                <IconButton
                  onClick={handlePrevious}
                  sx={{
                    position: "absolute",
                    left: 8,
                    color: "white",
                    bgcolor: "rgba(0, 0, 0, 0.5)",
                    "&:hover": { bgcolor: "rgba(0, 0, 0, 0.7)" },
                    zIndex: 1,
                  }}
                >
                  <NavigateBefore />
                </IconButton>
              )}

              <img
                src={photos[selectedPhotoIndex].url}
                alt={photos[selectedPhotoIndex].fileName}
                style={{
                  maxWidth: "100%",
                  maxHeight: "85vh",
                  objectFit: "contain",
                }}
              />

              {selectedPhotoIndex < photos.length - 1 && (
                <IconButton
                  onClick={handleNext}
                  sx={{
                    position: "absolute",
                    right: 8,
                    color: "white",
                    bgcolor: "rgba(0, 0, 0, 0.5)",
                    "&:hover": { bgcolor: "rgba(0, 0, 0, 0.7)" },
                    zIndex: 1,
                  }}
                >
                  <NavigateNext />
                </IconButton>
              )}

              {/* Photo counter */}
              <Box
                sx={{
                  position: "absolute",
                  bottom: 16,
                  left: 16,
                  bgcolor: "rgba(0, 0, 0, 0.7)",
                  color: "white",
                  px: 2,
                  py: 1,
                  borderRadius: 1,
                }}
              >
                <Typography variant="body2">
                  {selectedPhotoIndex + 1} / {photos.length}
                </Typography>
              </Box>

              {/* Metadata display */}
              {photos[selectedPhotoIndex].showMetadata &&
               (photos[selectedPhotoIndex].caption ||
                photos[selectedPhotoIndex].location ||
                photos[selectedPhotoIndex].photographer ||
                photos[selectedPhotoIndex].dateTaken) && (
                <Box
                  sx={{
                    position: "absolute",
                    bottom: 16,
                    right: 16,
                    maxWidth: "400px",
                    bgcolor: "rgba(0, 0, 0, 0.8)",
                    color: "white",
                    px: 2,
                    py: 1.5,
                    borderRadius: 1,
                    maxHeight: "200px",
                    overflowY: "auto",
                  }}
                >
                  {photos[selectedPhotoIndex].caption && (
                    <Typography variant="body2" sx={{ fontStyle: 'italic', mb: 1 }}>
                      {photos[selectedPhotoIndex].caption}
                    </Typography>
                  )}
                  {photos[selectedPhotoIndex].photographer && (
                    <Typography variant="caption" display="block">
                      Photo by: {photos[selectedPhotoIndex].photographer}
                    </Typography>
                  )}
                  {photos[selectedPhotoIndex].location && (
                    <Typography variant="caption" display="block">
                      📍 {photos[selectedPhotoIndex].location}
                    </Typography>
                  )}
                  {photos[selectedPhotoIndex].dateTaken && (
                    <Typography variant="caption" display="block">
                      📅 {new Date(photos[selectedPhotoIndex].dateTaken).toLocaleDateString()}
                    </Typography>
                  )}
                </Box>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default Photos;
