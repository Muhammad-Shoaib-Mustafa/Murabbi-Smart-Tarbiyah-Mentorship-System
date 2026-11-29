const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const TOKEN_KEY = "murabbi_token";

// Get saved authentication token
export const getAuthToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

// Save authentication token
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

// Remove authentication token
export const removeAuthToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

// Common API request function
export const apiRequest = async (path, options = {}) => {
  const token = getAuthToken();

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message || `Request failed (${response.status})`
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
};

export { API_BASE };