
import { apiRequest, removeAuthToken } from "./api";

// Register a new user
export const signupUser = async (userData) => {
  return await apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(userData),
  });
};

// Login user
export const loginUser = async (email, password, role) => {
  return await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
      role,
    }),
  });
};

// Verify email using OTP
export const verifyEmail = async (email, otp) => {
  return await apiRequest("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
};

// Resend verification code
export const resendVerification = async (email) => {
  return await apiRequest("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
};

// Forgot password - send reset OTP
export const forgotPassword = async (email) => {
  return await apiRequest("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
    }),
  });
};

// Reset password using OTP
export const resetPassword = async (
  email,
  otp,
  newPassword,
  confirmPassword
) => {
  return await apiRequest("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      otp,
      newPassword,
      confirmPassword,
    }),
  });
};

// Get currently authenticated user
export const getCurrentUser = async () => {
  return await apiRequest("/auth/me");
};

// Logout
export const logoutUser = () => {
  removeAuthToken();
  localStorage.removeItem("m_session");
};
