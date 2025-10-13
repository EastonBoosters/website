import React from "react";
import { Box, Paper, useTheme, useMediaQuery } from "@mui/material";

const SocialWidget: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  // Calculate scale factor based on screen size
  const getScale = () => {
    if (isMobile) {
      // For mobile, scale down to fit ~340px width
      return 0.68; // 340/500
    }
    if (isTablet) {
      return 0.85; // Slightly smaller on tablets
    }
    return 1; // Full size on desktop
  };

  const scale = getScale();
  const scaledHeight = 500 * scale;

  return (
    <Paper>
      <Box sx={{
        p: { xs: 1, sm: 2, md: 3 },
        display: "flex",
        justifyContent: "center",
        width: "100%",
        overflow: "hidden",
      }}>
        <Box sx={{
          width: "500px",
          maxWidth: "100%",
          height: `${scaledHeight}px`,
          overflow: "hidden",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
        }}>
          <Box sx={{
            transform: `scale(${scale})`,
            transformOrigin: "top center",
            width: "500px",
            height: "500px",
          }}>
            <iframe
              src="https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2Fprofile.php%3Fid%3D61579917967412&tabs=timeline&width=500&height=500&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&appId"
              width="500"
              height="500"
              style={{ border: "none", overflow: "hidden", display: "block" }}
              scrolling="no"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            ></iframe>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
};

export default SocialWidget;
