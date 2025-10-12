import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Paper,
  Box,
  Card,
  CardContent,
  Grid,
  CircularProgress,
  Alert,
} from "@mui/material";

const CONTENT_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/content/about";

interface BoardMember {
  name: string;
  role: string;
  bio?: string;
}

interface AboutContent {
  missionStatement: string;
  boardMembers: BoardMember[];
}

const About: React.FC = () => {
  const [content, setContent] = useState<AboutContent>({
    missionStatement: "",
    boardMembers: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(CONTENT_API);

      if (!response.ok) {
        throw new Error(`Failed to load content: ${response.status}`);
      }

      const data = await response.json();
      setContent(data.content || data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load content. Please try again later.");
      // Set default content on error
      setContent({
        missionStatement: "The Easton Boosters are dedicated to supporting the students and programs of Easton Jr/Sr High School. Our mission is to foster a community of support for academic, athletic, and extracurricular activities, ensuring every student has the opportunity to succeed.",
        boardMembers: [
          {
            name: "Ryan Bugbee",
            role: "President",
            bio: "The President role is the main leadership role in the boosters, if you see Ryan at the Easton high school or Junior High School Soccer or Basketball games feel free to ask him about the boosters!",
          },
          {
            name: "Nicole King",
            role: "Vice President",
            bio: "The Vice President is our second leadership position. Nicole is often at both Soccer and Basketball games cheering on the Bears.",
          },
          {
            name: "Jillian Cote",
            role: "Secretary",
            bio: "The Secretary keeps the boosters organized and moving forward. Jillian is also often at the High School Soccer and BasketBall games.",
          },
          {
            name: "Kathy Gundy",
            role: "Treasurer",
            bio: "The treasurer keeps track of all of our expenses and net assets. Kathy is also normally seen at both High School and Jr High soccer games and coaching the Cheerleaders at Basketball and other events.",
          },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          About Us
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {error && (
              <Alert severity="info" sx={{ mb: 4 }}>
                Using default content. {error}
              </Alert>
            )}

            <Paper sx={{ p: 2, mb: 4 }}>
              <Typography>{content.missionStatement}</Typography>
            </Paper>

            <Typography variant="h5" component="h2" gutterBottom>
              Board of Directors
            </Typography>

            {!content.boardMembers || content.boardMembers.length === 0 ? (
              <Alert severity="info">
                Board member information is being updated. Please check back soon.
              </Alert>
            ) : (
              <Grid container spacing={4} justifyContent="center">
                {content.boardMembers.map((member, index) => (
                  <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
                    <Card sx={{ height: "100%" }}>
                      <CardContent>
                        <Typography variant="h6" component="div">
                          {member.name}
                        </Typography>
                        <Typography sx={{ mb: 1.5 }} color="text.secondary">
                          {member.role}
                        </Typography>
                        <Typography variant="body2">{member.bio}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </>
        )}
      </Box>
    </Container>
  );
};

export default About;
