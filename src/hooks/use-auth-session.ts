import { useQuery } from "@tanstack/react-query";
import { getCurrentUser, type AppSession } from "@/lib/firebase-auth";

export const authSessionKey = ["auth-session"] as const;

/** Signed-in user from the API session (GET /auth/me); null when signed out. */
export function useAuthSession(): { session: AppSession | null; loading: boolean } {
  const { data, isPending } = useQuery({
    queryKey: authSessionKey,
    queryFn: async () => {
      const user = await getCurrentUser().catch(() => null);
      return user ? { user } : null;
    },
    staleTime: 60_000,
  });
  return { session: data ?? null, loading: isPending };
}
