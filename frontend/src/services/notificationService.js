import { apiRequest } from "./apiClient.js";
import { withQuery } from "../utils/dataHelpers.js";

export const getNotifications = (params = {}) =>
  apiRequest(withQuery("/notifications", params));

export const markNotificationRead = (notificationId) =>
  apiRequest(`/notifications/${notificationId}/read`, {
    method: "PATCH",
  });

export const markAllNotificationsRead = () =>
  apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
