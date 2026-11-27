import type { AppSession } from "@/lib/firebase-auth";

/** Private screens remain unavailable until the API supplies a verified identity. */
export function useAuthSession(): { session: AppSession | null; loading: boolean } {
  return { session: null, loading: false };
}
