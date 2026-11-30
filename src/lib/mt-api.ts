import { apiFetch, getApiToken, setApiToken } from "./api-client";

/** Error returned by the MouseTrap API ({ error: { code, message } }); message is already in Portuguese. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function refreshCsrf() {
  const res = await apiFetch("/auth/csrf");
  if (!res.ok) return null;
  const body = (await res.json().catch(() => null)) as { data?: { csrfToken?: string } } | null;
  const token = body?.data?.csrfToken ?? null;
  if (token) setApiToken(token);
  return token;
}

/**
 * JSON call to the API. Returns `data`; throws ApiError otherwise.
 * Data-changing calls get a fresh CSRF token when none is stored or the stored one is rejected.
 */
export async function apiJson<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  if (path === "/auth/register")
    throw new Error("As contas já estão cadastradas. Use a troca de senha.");
  const method = init.method ?? "GET";
  const send = () =>
    apiFetch(path, {
      method,
      ...(init.body !== undefined
        ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) }
        : {}),
    });
  if (method !== "GET" && !getApiToken() && !path.startsWith("/auth/")) await refreshCsrf();
  let res = await send();
  let payload = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { code?: string; message?: string };
  } | null;
  if (
    res.status === 403 &&
    payload?.error?.code === "CSRF_VALIDATION_FAILED" &&
    (await refreshCsrf())
  ) {
    res = await send();
    payload = (await res.json().catch(() => null)) as typeof payload;
  }
  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload?.error?.code ?? `HTTP_${res.status}`,
      payload?.error?.message ?? "Não foi possível concluir a ação. Tente novamente.",
    );
  }
  return (payload?.data ?? null) as T;
}

export type Raw = Record<string, unknown>;
/** Reads a string field, ignoring stray whitespace in stored keys and values. */
export function field(raw: Raw, ...keys: string[]): string {
  for (const key of keys) {
    const entry = Object.entries(raw).find(([k]) => k.trim() === key);
    const v = entry?.[1];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return "";
}
export const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);
