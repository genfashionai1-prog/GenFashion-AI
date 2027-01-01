/**
 * Authenticated API client for GenFashionAI.
 *
 * Automatically attaches the Firebase ID Token to every request
 * via the Authorization: Bearer <token> header.
 *
 * Usage:
 *   import { apiClient } from "@/lib/apiClient";
 *
 *   // GET request
 *   const users = await apiClient.get("/api/admin/users");
 *
 *   // POST request
 *   const result = await apiClient.post("/api/admin/users/123/role", { role: "admin" });
 *
 *   // DELETE request
 *   await apiClient.delete("/api/admin/users/123");
 */

import { auth } from "@/lib/firebase";

/**
 * Get the current user's Firebase ID Token.
 * Returns null if no user is logged in.
 */
async function getIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    // forceRefresh = false — uses cached token if still valid
    return await user.getIdToken(false);
  } catch (err) {
    console.error("[apiClient] Failed to get ID token:", err);
    return null;
  }
}

/**
 * Build headers with the Firebase Bearer token.
 */
async function buildHeaders(
  extraHeaders?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extraHeaders,
  };

  const token = await getIdToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Authenticated fetch wrapper.
 */
async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = await buildHeaders(
    options.headers as Record<string, string>
  );

  const response = await fetch(url, {
    ...options,
    headers,
  });

  return response;
}

/**
 * API client with convenience methods.
 */
export const apiClient = {
  /**
   * GET request with Firebase auth token.
   */
  async get<T = any>(url: string): Promise<T> {
    const res = await authFetch(url);
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(error.message || error.detail || `HTTP ${res.status}`);
    }
    return res.json();
  },

  /**
   * POST request with Firebase auth token.
   */
  async post<T = any>(url: string, body?: any): Promise<T> {
    const res = await authFetch(url, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(error.message || error.detail || `HTTP ${res.status}`);
    }
    return res.json();
  },

  /**
   * PUT request with Firebase auth token.
   */
  async put<T = any>(url: string, body?: any): Promise<T> {
    const res = await authFetch(url, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(error.message || error.detail || `HTTP ${res.status}`);
    }
    return res.json();
  },

  /**
   * DELETE request with Firebase auth token.
   */
  async delete<T = any>(url: string): Promise<T> {
    const res = await authFetch(url, { method: "DELETE" });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(error.message || error.detail || `HTTP ${res.status}`);
    }
    return res.json();
  },

  /**
   * Raw authenticated fetch — for cases needing custom handling.
   */
  fetch: authFetch,
  async patch<T = any>(url: string, body?: unknown): Promise<T> {
    const res = await authFetch(url, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  },
};
