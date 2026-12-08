import { useQuery } from "@tanstack/react-query";
import { getCurrentUser, type AppSession } from "@/lib/firebase-auth";

export const authSessionKey = ["auth-session"] as const;

/** Signed-in user from the API session; network failures are returned separately. */
export function useAuthSession(): {
  session: AppSession | null;
  loading: boolean;
  error: Error | null;
} {
  const { data, isPending, error } = useQuery({
    queryKey: authSessionKey,
    queryFn: async () => {
      const user = await getCurrentUser();
      return user ? { user } : null;
    },
    staleTime: 60_000,
  });
  return {
    session: data ?? null,
    loading: isPending,
    error: error instanceof Error ? error : null,
  };
}
