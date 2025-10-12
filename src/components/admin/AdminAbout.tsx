import React, { useState, useEffect } from "react";
import {
  Paper,
  Box,
  Button,
  Alert,
  CircularProgress,
  Typography,
  TextField,
  Card,
  CardContent,
  IconButton,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  Save,
  Refresh,
  Add,
  Delete,
  Edit,
} from "@mui/icons-material";

const CONTENT_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/content/about";
const ADMIN_CONTENT_API = "https://lax59q41dk.execute-api.us-east-2.amazonaws.com/prod/admin/content/about";

interface BoardMember {
  name: string;
  role: string;
  bio: string;
}

interface AboutContent {
  missionStatement: string;
  boardMembers: BoardMember[];
}

interface Props {
  idToken: string;
}

const AdminAbout: React.FC<Props> = ({ idToken }) => {
  console.log("AdminAbout component rendering");

  const [content, setContent] = useState<AboutContent>({
    missionStatement: "",
    boardMembers: [] as BoardMember[],  // Explicitly type as array
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<BoardMember | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(CONTENT_API);

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      console.log("API Response:", data); // Debug log

      // The API returns { content: { missionStatement, boardMembers } }
      // We need to extract the nested content
      if (data && typeof data === 'object') {
        // Check if data has a content property
        const contentData = data.content || data;

        // Ensure we have valid data structure
        setContent({
          missionStatement: contentData.missionStatement || "",
          boardMembers: Array.isArray(contentData.boardMembers) ? contentData.boardMembers : [],
        });
      } else {
        console.warn("Unexpected data structure:", data);
        // Fallback if structure is unexpected
        setContent({
          missionStatement: "",
          boardMembers: [],
        });
      }
    } catch (err) {
      console.error("Error loading content:", err);
      setError(err instanceof Error ? err.message : "Failed to load content. Please try again.");
      // Set default empty content on error
      setContent({
        missionStatement: "",
        boardMembers: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(ADMIN_CONTENT_API, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),  // Wrap content in an object
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        if (response.status === 403) {
          throw new Error("Access denied. Only eastonboosters.org accounts are allowed.");
        }
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      setSuccessMessage("About page content updated successfully!");
      setTimeout(() => setSuccessMessage(""), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save content. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleMissionStatementChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setContent({
      ...content,
      missionStatement: event.target.value,
    });
  };

  const handleAddMember = () => {
    setEditingMember({
      name: "",
      role: "",
      bio: "",
    });
    setEditingIndex(null);
    setEditDialogOpen(true);
  };

  const handleEditMember = (member: BoardMember, index: number) => {
    setEditingMember({ ...member });
    setEditingIndex(index);
    setEditDialogOpen(true);
  };

  const handleDeleteMember = (index: number) => {
    setContent({
      ...content,
      boardMembers: (content.boardMembers || []).filter((_, i) => i !== index),
    });
  };

  const handleSaveMember = () => {
    if (!editingMember) return;

    if (!editingMember.name.trim() || !editingMember.role.trim()) {
      setError("Name and role are required for board members");
      return;
    }

    if (editingIndex !== null) {
      // Edit existing member
      const updatedMembers = [...(content.boardMembers || [])];
      updatedMembers[editingIndex] = editingMember;
      setContent({
        ...content,
        boardMembers: updatedMembers,
      });
    } else {
      // Add new member
      setContent({
        ...content,
        boardMembers: [...(content.boardMembers || []), editingMember],
      });
    }

    setEditDialogOpen(false);
    setEditingMember(null);
    setEditingIndex(null);
  };

  // Ensure content always has the expected structure
  const safeContent = {
    missionStatement: content?.missionStatement || "",
    boardMembers: Array.isArray(content?.boardMembers) ? content.boardMembers : [],
  };
  console.log("SafeContent:", safeContent, "Type of boardMembers:", typeof safeContent.boardMembers, "Is Array:", Array.isArray(safeContent.boardMembers));

  try {
    return (
      <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Typography variant="h5">About Page Content</Typography>
        <Box>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadContent}
            disabled={loading || saving}
            sx={{ mr: 1 }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={20} /> : <Save />}
            onClick={handleSave}
            disabled={loading || saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMessage("")}>
          {successMessage}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Mission Statement Section */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Mission Statement
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={6}
              value={safeContent.missionStatement}
              onChange={handleMissionStatementChange}
              placeholder="Enter the organization's mission statement..."
              variant="outlined"
            />
          </Paper>

          {/* Board Members Section */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h6">Board Members</Typography>
              <Button
                variant="outlined"
                startIcon={<Add />}
                onClick={handleAddMember}
              >
                Add Member
              </Button>
            </Box>

            {!safeContent?.boardMembers || !Array.isArray(safeContent.boardMembers) || safeContent.boardMembers.length === 0 ? (
              <Box sx={{ p: 3, textAlign: "center" }}>
                <Typography variant="body1" color="text.secondary">
                  No board members added yet. Click "Add Member" to get started.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {Array.isArray(safeContent.boardMembers) && safeContent.boardMembers.map((member, index) => (
                  <Card key={index} variant="outlined">
                    <CardContent>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" gutterBottom>
                            {member.name}
                          </Typography>
                          <Typography variant="subtitle1" color="primary" gutterBottom>
                            {member.role}
                          </Typography>
                          <Divider sx={{ my: 1 }} />
                          <Typography variant="body2" color="text.secondary">
                            {member.bio || "No biography provided"}
                          </Typography>
                        </Box>
                        <Box>
                          <IconButton
                            size="small"
                            onClick={() => handleEditMember(member, index)}
                            sx={{ mr: 1 }}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDeleteMember(index)}
                          >
                            <Delete />
                          </IconButton>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            )}
          </Paper>

          <Box sx={{ mt: 3 }}>
            <Alert severity="info">
              <Typography variant="body2">
                <strong>Note:</strong> Changes are not published until you click "Save Changes".
                The public About page will be updated immediately after saving.
              </Typography>
            </Alert>
          </Box>
        </>
      )}

      {/* Edit/Add Member Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingIndex !== null ? "Edit Board Member" : "Add Board Member"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mt: 2 }}>
            <TextField
              label="Name"
              value={editingMember?.name || ""}
              onChange={(e) =>
                setEditingMember(editingMember ? { ...editingMember, name: e.target.value } : null)
              }
              fullWidth
              required
            />
            <TextField
              label="Role"
              value={editingMember?.role || ""}
              onChange={(e) =>
                setEditingMember(editingMember ? { ...editingMember, role: e.target.value } : null)
              }
              fullWidth
              required
              placeholder="e.g., President, Vice President, Secretary"
            />
            <TextField
              label="Biography"
              value={editingMember?.bio || ""}
              onChange={(e) =>
                setEditingMember(editingMember ? { ...editingMember, bio: e.target.value } : null)
              }
              fullWidth
              multiline
              rows={4}
              placeholder="Enter a brief biography..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveMember} variant="contained">
            {editingIndex !== null ? "Update" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
    );
  } catch (error) {
    console.error("Error in AdminAbout render:", error);
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          An error occurred while loading the About page editor.
          <br />
          Error details: {error instanceof Error ? error.message : String(error)}
        </Alert>
      </Box>
    );
  }
};

export default AdminAbout;
