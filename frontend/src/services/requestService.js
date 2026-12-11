import { apiRequest } from "./apiClient.js";
import { withQuery } from "../utils/dataHelpers.js";

export const getSubstitutionRequests = (params = {}) =>
  apiRequest(withQuery("/substitution-requests", params));

export const acceptSubstitutionRequest = (requestId, payload = {}) =>
  apiRequest(`/substitution-requests/${requestId}/accept`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const declineSubstitutionRequest = (requestId, payload) =>
  apiRequest(`/substitution-requests/${requestId}/decline`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
