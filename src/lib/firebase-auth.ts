import { apiFetch, apiLogin, setApiToken } from "./api-client";
import { refreshCsrf } from "./mt-api";

/** Compatibility identity supplied only by the MouseTrap API session. */
export type AppUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
  user_metadata: { full_name?: string; name?: string };
};
export type AppSession = { user: AppUser };

type ApiUser = Record<string, unknown>;
type MeResponse = {
  data?: { user?: ApiUser; profile?: ApiUser | null } | ApiUser | null;
};

function toAppUser(user: ApiUser, profile?: ApiUser | null): AppUser | null {
  const id = user["uid"] ?? user["id"] ?? user["user_id"] ?? user["sub"];
  if (typeof id !== "string" || !id) return null;
  const fullName = profile?.["full_name"] ?? profile?.["nome"];
  const name = user["name"] ?? user["full_name"] ?? fullName;
  const verified = user["emailVerified"] ?? user["email_verified"] ?? true;
  return {
    id,
    email: typeof user["email"] === "string" ? user["email"] : "",
    emailVerified: verified === true,
    isAdmin: user["isAdmin"] === true,
    user_metadata: {
      ...(typeof fullName === "string" ? { full_name: fullName } : {}),
      ...(typeof name === "string" ? { name } : {}),
    },
  };
}

/** Read identity from the API session; a CSRF token by itself never means signed in. */
export async function getCurrentUser(): Promise<AppUser | null> {
  if (typeof window === "undefined") return null;
  try {
    const response = await apiFetch("/auth/me");
    if (!response.ok) return null;
    const payload = (await response.json().catch(() => null)) as MeResponse | null;
    const data = payload?.data;
    if (!data || typeof data !== "object") return null;
    const user =
      "user" in data && data.user && typeof data.user === "object" ? data.user : (data as ApiUser);
    const profile =
      "profile" in data && data.profile && typeof data.profile === "object" ? data.profile : null;
    return toAppUser(user, profile);
  } catch {
    return null;
  }
}

export function forgetCurrentUser() {
  // API identity is re-read from /auth/me whenever a private route needs it.
}

export async function requireCurrentUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

export async function signIn(email: string, password: string) {
  forgetCurrentUser();
  setApiToken(null);
  await apiLogin(email, password);
  await refreshCsrf();
}

export async function sendVerificationEmail() {
  throw new Error("A confirmação de e-mail deve ser solicitada pelo serviço de autenticação.");
}

export async function signOutUser() {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } finally {
    setApiToken(null);
    forgetCurrentUser();
  }
}
