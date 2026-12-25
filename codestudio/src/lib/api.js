
const API_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:5000"

  ).replace(/\/$/, ""); // Remove trailing slash if present

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("code_studio_token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    const error = new Error("Invalid response from server");
    error.status = response.status;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      data.message || data.error || "Something went wrong"
    );

    error.status = response.status;
    throw error;
  }

  return data;
}
