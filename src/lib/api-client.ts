export const API_BASE = "https://apimousetrap.enki.dev.br";
const KEY = "mtcr-csrf-token";

export function getApiToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY);
}
export function setApiToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(KEY, token);
  else window.localStorage.removeItem(KEY);
}

/** POST /auth/login; on 200 stores data.csrfToken for later calls. */
export async function apiLogin(email: string, password: string): Promise<string> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  if (res.status !== 200) throw new Error(`api-login-${res.status}`);
  const payload = (await res.json()) as { data?: { csrfToken?: string } };
  const token = payload.data?.csrfToken;
  if (!token) throw new Error("api-login-no-token");
  setApiToken(token);
  return token;
}

/** fetch wrapper that sends the stored token on every later call. */
export function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = getApiToken();
  if (token) {
    headers.set("X-CSRF-Token", token);
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include" });
}
