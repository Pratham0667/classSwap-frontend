const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) throw new Error("VITE_API_BASE_URL is not configured.");

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      // Confirm cookie/session requirements with the backend before enabling this globally.
      credentials: options.credentials ?? "include",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Could not reach the configured API. Check the server, network, and CORS configuration.");
    }
    throw error;
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof body === "object" && typeof body?.detail === "string" && body.detail.trim()
      ? body.detail
      : `The API request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return body;
}
