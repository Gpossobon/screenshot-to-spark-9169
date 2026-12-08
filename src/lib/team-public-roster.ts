import { requireCurrentUser } from "@/lib/firebase-auth";
import { field, type Raw } from "@/lib/mt-api";
import { teamCaptainId } from "@/lib/team-rules";
import { isFirestoreAdmin, listFirestoreRows, updateFirestoreRow } from "@/lib/firestore-data";

function namedMember(value: unknown, profiles: Map<string, string>) {
  if (typeof value === "string") {
    const name = profiles.get(value);
    return name ? { idGoogle: value, nome: name } : value;
  }
  if (!value || typeof value !== "object") return value;
  const member = value as Raw;
  const id = field(member, "idGoogle", "user_id", "uid", "id");
  const name = field(member, "nome", "full_name", "name") || profiles.get(id);
  return id && name ? { ...member, idGoogle: id, nome: name } : member;
}

/** Denormalize names into public team documents without publishing academic fields. */
export async function syncPublicTeamRoster() {
  const user = await requireCurrentUser();
  if (!(await isFirestoreAdmin(user.id))) throw new Error("Somente administradores podem sincronizar nomes.");

  const [teams, students] = await Promise.all([
    listFirestoreRows("equipes"),
    listFirestoreRows("alunos"),
  ]);
  const profiles = new Map<string, string>();
  for (const student of students) {
    const id = field(student, "idGoogle", "uid", "id");
    const name = field(student, "nome", "full_name", "name");
    if (id && name) profiles.set(id, name);
  }

  let updated = 0;
  await Promise.all(
    teams.map(async (team) => {
      const next: Raw = {};
      const memberKey = ["integrantes", "membros", "members", "memberIds"].find((key) =>
        Array.isArray(team[key]),
      );
      if (memberKey) {
        const values = team[memberKey] as unknown[];
        const named = values.map((value) => namedMember(value, profiles));
        if (JSON.stringify(named) !== JSON.stringify(values)) next[memberKey] = named;
      }

      const captainKey = ["capitao", "captain", "captainId"].find((key) => key in team);
      if (captainKey) {
        const captain = team[captainKey];
        const named = namedMember(captain, profiles);
        if (JSON.stringify(named) !== JSON.stringify(captain)) next[captainKey] = named;
      } else {
        const captainId = teamCaptainId(team as Raw);
        const name = profiles.get(captainId);
        if (captainId && name) next["captainId"] = { idGoogle: captainId, nome: name };
      }

      if (Object.keys(next).length) {
        await updateFirestoreRow("equipes", field(team, "id"), next);
        updated++;
      }
    }),
  );
  return updated;
}
