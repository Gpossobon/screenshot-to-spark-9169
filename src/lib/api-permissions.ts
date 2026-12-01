import { requireCurrentUser } from "./firebase-auth";
import { apiJson, field, type Raw } from "./mt-api";
export function isTeamCaptain(team: Raw | null | undefined, uid: string) {
  return !!uid && !!team && field(team, "capitao") === uid;
}
/** UI mirror only. The external API must verify its session and enforce this on every write. */
export async function requireTeamManager(id: string): Promise<Raw> {
  const user = await requireCurrentUser();
  const team = await apiJson<Raw>(`/equipes/${encodeURIComponent(id)}`);
  if (!isTeamCaptain(team, user.id))
    throw new Error(
      "Somente o capitão desta equipe ou um administrador confirmado pode alterar este registro.",
    );
  return team;
}
/** No verified admin identity endpoint exists in the README: deny, never infer from profile/email. */
export function requireVerifiedAdmin(): never {
  throw new Error(
    "A API ainda não confirma o acesso de administrador. Esta ação permanece bloqueada.",
  );
}
