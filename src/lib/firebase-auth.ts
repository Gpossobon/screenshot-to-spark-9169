import { setApiToken } from "@/lib/api-client";

export type AppUser = {
  id: string;
  email: string;
  user_metadata: { full_name?: string | undefined; name?: string | undefined };
};
export type AppSession = { user: AppUser };

/** No verified identity endpoint is configured. A CSRF token is not a user identity.
 * Keep private Firestore screens locked rather than inventing a UID or bypassing rules.
 * This module keeps its old name for compatibility with the paused data screens.
 */
export async function getCurrentUser(): Promise<AppUser | null> {
  return null;
}

export async function requireCurrentUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

/** Clears local API credentials; remote logout needs the API's logout endpoint. */
export async function signOutUser() {
  setApiToken(null);
}

/** Firestore documents are untyped; read fields loosely. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const anyData = (s: { data(): unknown }): any => s.data() ?? {};
