import { apiRequest } from "./apiClient.js";

export const login = (payload) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const verifyMfa = (payload) =>
  apiRequest("/auth/verify-mfa", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getCurrentUser = () => apiRequest("/auth/me");

export const logoutSession = () =>
  apiRequest("/auth/logout", {
    method: "POST",
  });
