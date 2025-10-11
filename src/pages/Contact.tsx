import React, { useState } from "react";
import {
  Container,
  Typography,
  Paper,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import { Phone, Email, LocationOn, Schedule } from "@mui/icons-material";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { config, validateEnv } from "../config/env";
import { analytics } from "../utils/analytics";

const Contact: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [alertMessage, setAlertMessage] = useState("");
  const { executeRecaptcha } = useGoogleReCaptcha();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setAlertMessage("");

    // Track form submission attempt
    analytics.formSubmitted();

    const envValidation = validateEnv();
    if (!envValidation.isValid) {
      setStatus("error");
      const errorMsg = "API Gateway URL is not configured. Please contact the site administrator.";
      setAlertMessage(errorMsg);
      console.error("Missing environment variables:", envValidation.missingVars);
      analytics.formError("Configuration error: Missing environment variables");
      return;
    }

    // Get reCAPTCHA token
    let recaptchaToken = "";
    if (executeRecaptcha && config.recaptchaSiteKey) {
      try {
        recaptchaToken = await executeRecaptcha("contact_form_submit");
      } catch (error) {
        console.error("reCAPTCHA error:", error);
        // Continue without reCAPTCHA if it fails
      }
    }

    try {
      const response = await fetch(config.apiGatewayUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, message, recaptchaToken }),
      });

      const result = await response.json();

      if (response.ok) {
        setStatus("success");
        setAlertMessage(
          "Message sent successfully! We will get back to you soon."
        );
        setName("");
        setEmail("");
        setMessage("");
        // Track successful submission
        analytics.formSuccess();
      } else {
        setStatus("error");
        const errorMsg = result.message || "Failed to send message. Please try again.";
        setAlertMessage(errorMsg);
        // Track form error
        analytics.formError(result.message || "Unknown API error");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setStatus("error");
      setAlertMessage("An unexpected error occurred. Please try again later.");
      // Track network error
      analytics.formError("Network error: Unable to reach server");
    }
  };

  // Track when user starts filling the form (focus on first field)
  const handleFormStart = () => {
    if (status === "idle") {
      analytics.formStarted();
      setStatus("idle"); // Keep status as idle, just track the event
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Contact Us
        </Typography>

        {/* Contact Information Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <Phone sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6">Phone</Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">
                  (555) 123-4567
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Monday - Friday: 9:00 AM - 5:00 PM
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <Email sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6">Email</Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">
                  info@eastonboosters.org
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  We typically respond within 24-48 hours
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <LocationOn sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6">Location</Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">
                  Easton High School
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  319 Morgnec Road
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Easton, CT 06612
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <Schedule sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6">Office Hours</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Monday - Friday: 9:00 AM - 5:00 PM
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Saturday: By appointment only
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sunday: Closed
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Contact Form */}
        <Typography variant="h5" component="h2" gutterBottom sx={{ mt: 4 }}>
          Send Us a Message
        </Typography>
        <Paper sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <TextField
              label="Name"
              fullWidth
              margin="normal"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onFocus={handleFormStart}
              required
              disabled={status === "loading"}
            />
            <TextField
              label="Email"
              type="email"
              fullWidth
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === "loading"}
            />
            <TextField
              label="Message"
              multiline
              rows={4}
              fullWidth
              margin="normal"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              disabled={status === "loading"}
            />
            <Box sx={{ mt: 2, position: "relative" }}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                disabled={status === "loading"}
              >
                Send Message
              </Button>
              {status === "loading" && (
                <CircularProgress
                  size={24}
                  sx={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    marginTop: "-12px",
                    marginLeft: "-12px",
                  }}
                />
              )}
            </Box>
          </form>
          {alertMessage && (
            <Alert
              severity={status === "success" ? "success" : "error"}
              sx={{ mt: 2 }}
            >
              {alertMessage}
            </Alert>
          )}
          {config.recaptchaSiteKey && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
              This site is protected by reCAPTCHA and the Google{" "}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                Privacy Policy
              </a>{" "}
              and{" "}
              <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
                Terms of Service
              </a>{" "}
              apply.
            </Typography>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default Contact;
