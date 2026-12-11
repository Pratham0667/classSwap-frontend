import { apiRequest } from "./apiClient.js";

export const getTimetable = (params = "") => apiRequest(`/timetable${params}`);
