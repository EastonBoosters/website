import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Paper,
  Box,
  Tabs,
  Tab,
  Avatar,
  Button,
  Alert,
} from "@mui/material";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import AdminSubmissions from "../components/admin/AdminSubmissions";
import AdminPhotos from "../components/admin/AdminPhotos";
import AdminAbout from "../components/admin/AdminAbout";

declare const gapi: any;

const GOOGLE_CLIENT_ID = "1016875696163-obcbar4sp22ar4lo0o6a4ejr3cjn18q2.apps.googleusercontent.com";
const SHEETS_DISCOVERY_DOC = "https://sheets.googleapis.com/$discovery/rest?version=v4";

interface UserInfo {
  email: string;
  name: string;
  picture: string;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const Admin: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [error, setError] = useState("");
  const [idToken, setIdToken] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [gapiReady, setGapiReady] = useState(false);

  useEffect(() => {
    // Load Google API script
    const script = document.createElement("script");
    script.src = "https://apis.google.com/js/api.js";
    script.onload = () => {
      gapi.load("client", async () => {
        await gapi.client.init({
          apiKey: "",
          discoveryDocs: [SHEETS_DISCOVERY_DOC],
        });
        setGapiReady(true);
      });
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    const token = credentialResponse.credential;
    setIdToken(token);
    setError("");

    // Decode token to get user info
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      const payload = JSON.parse(jsonPayload);
      setUserInfo({
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
      });
    } catch (err) {
      console.error("Error decoding token:", err);
    }
  };

  const handleGoogleError = () => {
    setError("Google Sign-In failed. Please try again.");
  };

  const handleSignOut = () => {
    setIdToken(null);
    setUserInfo(null);
    setError("");
    setTabValue(0);
  };

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  if (!idToken) {
    return (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <Container maxWidth="sm">
          <Box sx={{ my: 4 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              Admin Login
            </Typography>
            <Paper sx={{ p: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                This page is for authorized administrators only. Sign in with your @eastonboosters.org Google Workspace account.
              </Typography>
              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}
              <Box sx={{ display: "flex", justifyContent: "center" }}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                />
              </Box>
            </Paper>
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Access Restricted:</strong> Only eastonboosters.org Google Workspace accounts can access this page.
                <br />
                <strong>Security:</strong> Authentication is handled by Google OAuth 2.0 with server-side token verification.
              </Typography>
            </Alert>
          </Box>
        </Container>
      </GoogleOAuthProvider>
    );
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Container maxWidth="lg">
        <Box sx={{ my: 4 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Box>
              <Typography variant="h4" component="h1">
                Admin Dashboard
              </Typography>
              {userInfo && (
                <Box sx={{ display: "flex", alignItems: "center", mt: 1 }}>
                  <Avatar src={userInfo.picture} sx={{ width: 24, height: 24, mr: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Signed in as {userInfo.email}
                  </Typography>
                </Box>
              )}
            </Box>
            <Button
              variant="outlined"
              color="error"
              onClick={handleSignOut}
            >
              Sign Out
            </Button>
          </Box>

          <Paper sx={{ mb: 3 }}>
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              aria-label="admin tabs"
              sx={{ borderBottom: 1, borderColor: 'divider' }}
            >
              <Tab label="Contact Submissions" />
              <Tab label="Photo Gallery" />
              <Tab label="About Page" />
            </Tabs>
          </Paper>

          <TabPanel value={tabValue} index={0}>
            <AdminSubmissions idToken={idToken} gapiReady={gapiReady} />
          </TabPanel>
          <TabPanel value={tabValue} index={1}>
            <AdminPhotos idToken={idToken} />
          </TabPanel>
          <TabPanel value={tabValue} index={2}>
            <AdminAbout idToken={idToken} />
          </TabPanel>
        </Box>
      </Container>
    </GoogleOAuthProvider>
  );
};

export default Admin;
