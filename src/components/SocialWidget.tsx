import React from "react";
import { Box, Paper } from "@mui/material";

const SocialWidget: React.FC = () => {
  return (
    <Paper>
      <Box sx={{
        p: { xs: 1, sm: 2, md: 3 },
        display: "flex",
        justifyContent: "center",
        width: "100%",
      }}>
        <Box sx={{
          position: "relative",
          width: "100%",
          maxWidth: "500px",
          overflow: "hidden",
          "& iframe": {
            width: "100% !important",
            maxWidth: "100% !important",
          }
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
    </Paper>
  );
};

export default SocialWidget;
