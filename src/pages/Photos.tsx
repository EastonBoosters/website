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
} from "@mui/material";
import { Close, NavigateBefore, NavigateNext } from "@mui/icons-material";

const PHOTOS_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/photos";

interface Photo {
  photoId: string;
  fileName: string;
  uploadedAt: string;
  url: string;
}

const Photos: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(PHOTOS_API);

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
      }));
      setPhotos(mappedPhotos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos. Please try again later.");
    } finally {
      setLoading(false);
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

              <Box
                sx={{
                  position: "absolute",
                  bottom: 16,
                  left: "50%",
                  transform: "translateX(-50%)",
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
            </>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default Photos;
