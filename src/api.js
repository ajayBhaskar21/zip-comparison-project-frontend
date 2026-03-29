/**
 * API client for the ZIP Comparison backend.
 */

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

/**
 * Upload two ZIP files and compare them.
 * @param {File} originalFile
 * @param {File} modifiedFile
 * @returns {Promise<object>} ComparisonResult
 */
export async function uploadAndCompare(originalFile, modifiedFile) {
  const formData = new FormData();
  formData.append("original", originalFile);
  formData.append("modified", modifiedFile);

  const response = await fetch(`${API_BASE}/api/compare`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed (${response.status})`);
  }

  return response.json();
}

/**
 * List all past comparisons.
 * @returns {Promise<object[]>} ComparisonListItem[]
 */
export async function getComparisons() {
  const response = await fetch(`${API_BASE}/api/comparisons`);
  if (!response.ok) throw new Error("Failed to fetch comparisons.");
  return response.json();
}

/**
 * Get a specific comparison by ID.
 * @param {string} id
 * @returns {Promise<object>} ComparisonResult
 */
export async function getComparison(id) {
  const response = await fetch(`${API_BASE}/api/comparisons/${id}`);
  if (!response.ok) throw new Error("Comparison not found.");
  return response.json();
}

/**
 * Delete a comparison by ID.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteComparison(id) {
  const response = await fetch(`${API_BASE}/api/comparisons/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete comparison.");
}
