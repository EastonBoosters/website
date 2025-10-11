import React, { useState, useEffect } from "react";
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
} from "@mui/material";
import { Download, Search, Refresh } from "@mui/icons-material";

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  expiresAt?: number;
}

const Admin: React.FC = () => {
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");

  // Simple password protection (for demo - use proper auth in production)
  const handleLogin = () => {
    if (password === "EastonBoosters2025!") {
      setIsAuthenticated(true);
      setError("");
      loadSubmissions();
    } else {
      setError("Invalid password");
    }
  };

  const loadSubmissions = async () => {
    setLoading(true);
    setError("");

    try {
      // Note: This requires an additional Lambda function to scan DynamoDB
      // For now, this is a frontend-only implementation
      // In production, create a secure API endpoint that requires authentication

      setError(
        "Admin API not yet implemented. This requires a secure Lambda function to query DynamoDB submissions."
      );

      // Example of what the API call would look like:
      // const response = await fetch('https://api.example.com/admin/submissions', {
      //   headers: {
      //     'Authorization': `Bearer ${authToken}`,
      //   },
      // });
      // const data = await response.json();
      // setSubmissions(data.items);
    } catch (err) {
      setError("Failed to load submissions. Please try again.");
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

  const filteredSubmissions = submissions.filter(
    (sub) =>
      sub.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <Container maxWidth="sm">
        <Box sx={{ my: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Admin Login
          </Typography>
          <Paper sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This page is for authorized administrators only.
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <TextField
              label="Password"
              type="password"
              fullWidth
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleLogin()}
              sx={{ mb: 2 }}
            />
            <Button
              variant="contained"
              fullWidth
              onClick={handleLogin}
              disabled={!password}
            >
              Login
            </Button>
          </Paper>
          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Demo Password:</strong> EastonBoosters2025!
              <br />
              <strong>Note:</strong> This is a demonstration. In production, implement proper authentication with AWS Cognito or similar.
            </Typography>
          </Alert>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
          <Typography variant="h4" component="h1">
            Contact Form Submissions
          </Typography>
          <Box>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadSubmissions}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Download />}
              onClick={exportToCSV}
              disabled={submissions.length === 0}
            >
              Export CSV
            </Button>
          </Box>
        </Box>

        {error && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Implementation Note:</strong> This admin dashboard requires a secure backend API to query DynamoDB submissions.
            See <code>aws/ADMIN_API.md</code> for implementation instructions.
          </Typography>
        </Alert>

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
  );
};

export default Admin;
