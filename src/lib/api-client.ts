/** Same-origin relay (src/routes/api/mt/$.ts) to the deployed MouseTrap API. */
export const API_BASE = "/api/mt";
const KEY = "mtcr-csrf-token";
const SESSION_KEY = "mtcr-api-session";
let csrfToken: string | null = null;

export function getApiToken(): string | null {
  if (typeof window === "undefined") return null;
  return csrfToken ?? window.localStorage.getItem(KEY);
}
export function setApiToken(token: string | null) {
  if (typeof window === "undefined") return;
  csrfToken = token;
  if (token) window.localStorage.setItem(KEY, token);
  else {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(SESSION_KEY);
  }
}

function keepSession(res: Response) {
  const incoming = res.headers.get("x-mt-session");
  if (!incoming || typeof window === "undefined") return;
  const cookies = new Map<string, string>();
  for (const header of [window.localStorage.getItem(SESSION_KEY) ?? "", incoming]) {
    for (const pair of header.split(";")) {
      const separator = pair.indexOf("=");
      if (separator < 1) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      if (name) cookies.set(name, `${name}=${value}`);
    }
  }
  window.localStorage.setItem(SESSION_KEY, [...cookies.values()].join("; "));
}

/** POST /auth/login; on 200 stores data.csrfToken for later calls. */
export async function apiLogin(email: string, password: string): Promise<string> {
  setApiToken(null);
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  keepSession(res);
  const payload = (await res.json().catch(() => null)) as {
    data?: { csrfToken?: string };
    error?: { message?: string };
  } | null;
  if (res.status !== 200) {
    const error = new Error(payload?.error?.message ?? `api-login-${res.status}`);
    if (payload?.error?.message) error.name = "ApiError";
    throw error;
  }
  const token = payload?.data?.csrfToken;
  if (!token) throw new Error("api-login-no-token");
  setApiToken(token);
  return token;
}

/** fetch wrapper that sends the stored CSRF token and session to the same-origin relay. */
export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = getApiToken();
  if (token) headers.set("X-CSRF-Token", token);
  const session = typeof window === "undefined" ? null : window.localStorage.getItem(SESSION_KEY);
  if (session) headers.set("X-MT-Session", session);
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include" });
  keepSession(res);
  return res;
}

/** Public GET request that deliberately sends no API session or CSRF credentials. */
export async function publicApiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
}
