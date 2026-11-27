import { apiJson, ApiError, type Raw } from "@/lib/mt-api";
import { apiLogin, setApiToken } from "@/lib/api-client";

export type AppUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  user_metadata: { full_name?: string | undefined; name?: string | undefined };
};
export type AppSession = { user: AppUser };

type MePayload = { user?: Raw | null; profile?: Raw | null } | null;

/** Turns GET /auth/me into the app's user; null without a valid API session. */
export function toAppUser(payload: MePayload): AppUser | null {
  const u = payload?.user;
  const id = typeof u?.["uid"] === "string" ? u["uid"] : "";
  if (!u || !id) return null;
  const nome = typeof payload?.profile?.["nome"] === "string" ? payload.profile["nome"] : undefined;
  return {
    id,
    email: typeof u["email"] === "string" ? u["email"] : "",
    emailVerified: u["emailVerified"] === true,
    user_metadata: nome ? { full_name: nome } : {},
  };
}

let pending: Promise<AppUser | null> | null = null;

/** Identity verified by the API session cookie (GET /auth/me); the module name is historical. */
export function getCurrentUser(): Promise<AppUser | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  pending ??= apiJson<MePayload>("/auth/me")
    .then(toAppUser)
    .catch((e) => {
      if (e instanceof ApiError && e.status === 401) return null;
      pending = null;
      throw e;
    });
  return pending;
}

export function forgetCurrentUser() {
  pending = null;
}

export async function requireCurrentUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

export async function signIn(email: string, password: string) {
  forgetCurrentUser();
  await apiLogin(email, password);
}

/** POST /auth/logout (revokes the session everywhere), then clears local credentials. */
export async function signOutUser() {
  try {
    await apiJson("/auth/logout", { method: "POST" });
  } catch {
    // Local credentials are cleared either way.
  }
  setApiToken(null);
  forgetCurrentUser();
}
