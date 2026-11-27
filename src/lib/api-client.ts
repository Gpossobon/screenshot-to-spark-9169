/** Same-origin relay (src/routes/api/mt/$.ts) to https://apimousetrap.enki.dev.br. */
export const API_BASE = "/api/mt";
const KEY = "mtcr-csrf-token";
const SESSION_KEY = "mtcr-api-session";

export function getApiToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY);
}
export function setApiToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(KEY, token);
  else {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(SESSION_KEY);
  }
}

function keepSession(res: Response) {
  const s = res.headers.get("x-mt-session");
  if (s && typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, s);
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
  keepSession(res);
  const payload = (await res.json()) as { data?: { csrfToken?: string } };
  const token = payload.data?.csrfToken;
  if (!token) throw new Error("api-login-no-token");
  setApiToken(token);
  return token;
}

/** fetch wrapper that sends the stored token (X-CSRF-Token) and session on every later call. */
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
