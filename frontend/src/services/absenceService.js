import { apiRequest } from "./apiClient.js";

export const submitAbsence = (payload) => apiRequest("/absences", {
  method: "POST",
  body: JSON.stringify(payload),
});

export const submitEmergencyAbsence = (payload) => apiRequest("/absences/emergency", {
  method: "POST",
  body: JSON.stringify(payload),
});
