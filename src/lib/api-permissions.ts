import { requireCurrentUser } from "./firebase-auth";
import { getFirestoreRow } from "./firestore-data";
import type { Raw } from "./mt-api";
import { teamCaptainId } from "./team-rules";

export function isTeamCaptain(team: Raw | null | undefined, uid: string) {
  return !!uid && !!team && teamCaptainId(team) === uid;
}

export async function requireTeamManager(id: string): Promise<Raw> {
  const user = await requireCurrentUser();
  const team = await getFirestoreRow("equipes", id);
  if (!team) throw new Error("Equipe não encontrada.");
  if (!isTeamCaptain(team as Raw, user.id) && !user.isAdmin)
    throw new Error(
      "Somente o capitão desta equipe ou um administrador pode alterar este registro.",
    );
  return team as Raw;
}

export async function requireVerifiedAdmin() {
  const user = await requireCurrentUser();
  if (!user.isAdmin)
    throw new Error("Somente administradores podem realizar esta operação.");
  return user;
}
