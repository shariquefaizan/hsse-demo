const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

/**
 * Upload document with file and metadata
 * @param {Object} data - Upload data
 * @param {File} data.file - File to upload
 * @param {string} data.title - Document title
 * @param {string} data.category - Document category
 * @param {string} data.metadata - Metadata JSON string
 * @returns {Promise<Object>} Upload response
 */
export const uploadDocument = async ({ file, title, category, metadata }) => {
  const token = localStorage.getItem("token");
  
  const formData = new FormData();
  formData.append("file", file);
  formData.append("title", title);
  formData.append("category", category);
  formData.append("metadata", metadata || "{}");

  const response = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      // Note: Do NOT set Content-Type - browser will set it with boundary
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Upload failed");
  }

  return response.json();
};

/**
 * Update document with optional file replacement
 */
export const updateDocument = async (documentId, { file, title, category, status, metadata }) => {
  const token = localStorage.getItem("token");
  
  const formData = new FormData();
  formData.append("title", title);
  formData.append("category", category);
  formData.append("status", status);
  formData.append("metadata", metadata || "{}");
  
  if (file) {
    formData.append("file", file);
  }

  const response = await fetch(`${API_BASE}/api/documents/${documentId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      // Note: Do NOT set Content-Type - browser will set it with boundary
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Update failed");
  }

  return response.json();
};

/**
 * Fetch all documents with filters
 */
export const fetchDocuments = async (params = {}) => {
  const token = localStorage.getItem("token");
  const queryString = new URLSearchParams(params).toString();
  
  const response = await fetch(`${API_BASE}/api/documents?${queryString}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch documents");
  }

  return response.json();
};

/**
 * Delete document
 */
export const deleteDocument = async (documentId) => {
  const token = localStorage.getItem("token");
  
  const response = await fetch(`${API_BASE}/api/documents/${documentId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Delete failed");
  }

  return response.json();
};

/**
 * Download document
 */
export const downloadDocument = (filename) => {
  window.open(`${API_BASE}/uploads/${filename}`, '_blank');
};
