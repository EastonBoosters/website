import React, { useState } from "react";
import {
  Container,
  Typography,
  Paper,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Alert,
  CircularProgress,
  Chip,
  TextField,
  InputAdornment,
  Avatar,
} from "@mui/material";
import { Download, Search, Refresh, TableChart } from "@mui/icons-material";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";

const GOOGLE_CLIENT_ID = "1016875696163-obcbar4sp22ar4lo0o6a4ejr3cjn18q2.apps.googleusercontent.com";
const ADMIN_API_URL = "https://kmppiucahe.execute-api.us-east-2.amazonaws.com/prod/admin/submissions";

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  expiresAt?: number;
}

interface UserInfo {
  email: string;
  name: string;
  picture: string;
}

const Admin: React.FC = () => {
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [idToken, setIdToken] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  const handleGoogleSuccess = async (credentialResponse: any) => {
    const token = credentialResponse.credential;
    setIdToken(token);
    setError("");
    await loadSubmissions(token);
  };

  const handleGoogleError = () => {
    setError("Google Sign-In failed. Please try again.");
  };

  const loadSubmissions = async (token?: string) => {
    const authToken = token || idToken;
    if (!authToken) {
      setError("Not authenticated. Please sign in.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(ADMIN_API_URL, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("Access denied. Only eastonboosters.org accounts are allowed.");
        }
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      setSubmissions(data.submissions || []);
      setUserInfo(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load submissions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    if (submissions.length === 0) {
      alert("No submissions to export");
      return;
    }

    // Create CSV content
    const headers = ["ID", "Name", "Email", "Message", "Submitted At", "Expires At"];
    const rows = submissions.map((sub) => [
      sub.id,
      sub.name,
      sub.email,
      sub.message.replace(/"/g, '""'), // Escape quotes
      new Date(sub.createdAt).toLocaleString(),
      sub.expiresAt ? new Date(sub.expiresAt * 1000).toLocaleString() : "N/A",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `contact-submissions-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToGoogleSheets = () => {
    if (submissions.length === 0) {
      alert("No submissions to export");
      return;
    }

    // Create CSV content with proper escaping for Google Sheets
    const headers = ["ID", "Name", "Email", "Message", "Submitted At", "Expires At"];
    const rows = submissions.map((sub) => [
      sub.id,
      sub.name,
      sub.email,
      sub.message.replace(/"/g, '""').replace(/\n/g, " "), // Escape quotes and replace newlines
      new Date(sub.createdAt).toLocaleString(),
      sub.expiresAt ? new Date(sub.expiresAt * 1000).toLocaleString() : "N/A",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    // Create and download file optimized for Google Sheets import
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `easton-boosters-submissions-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show instructions for importing to Google Sheets
    setTimeout(() => {
      alert(
        "CSV file downloaded!\n\n" +
        "To import to Google Sheets:\n" +
        "1. Go to sheets.google.com\n" +
        "2. Click 'File' > 'Import'\n" +
        "3. Click 'Upload' and select the downloaded CSV file\n" +
        "4. Choose 'Replace spreadsheet' or 'Insert new sheet'\n" +
        "5. Click 'Import data'\n\n" +
        "The file is formatted for easy import with all data properly escaped."
      );
    }, 500);
  };

  const filteredSubmissions = submissions.filter(
    (sub) =>
      sub.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSignOut = () => {
    setIdToken(null);
    setUserInfo(null);
    setSubmissions([]);
    setError("");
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
                Contact Form Submissions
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
            <Box>
              <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={() => loadSubmissions()}
                disabled={loading}
                sx={{ mr: 1 }}
              >
                Refresh
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={exportToCSV}
                disabled={submissions.length === 0}
                sx={{ mr: 1 }}
              >
                Export CSV
              </Button>
              <Button
                variant="contained"
                startIcon={<TableChart />}
                onClick={exportToGoogleSheets}
                disabled={submissions.length === 0}
                sx={{ mr: 1 }}
              >
                Export to Sheets
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </Box>
          </Box>

          {error && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

        <Paper sx={{ mb: 3, p: 2 }}>
          <TextField
            fullWidth
            placeholder="Search by name, email, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
        </Paper>

        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Message</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : filteredSubmissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography variant="body2" color="text.secondary">
                        No submissions found. {searchTerm && "Try a different search term."}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSubmissions.map((sub) => (
                    <TableRow key={sub.id}>
                      <TableCell>
                        {new Date(sub.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{sub.name}</TableCell>
                      <TableCell>{sub.email}</TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          sx={{
                            maxWidth: 300,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {sub.message}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label="Unread"
                          color="primary"
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Showing {filteredSubmissions.length} of {submissions.length} submissions
          </Typography>
        </Box>
      </Box>
    </Container>
    </GoogleOAuthProvider>
  );
};

export default Admin;
