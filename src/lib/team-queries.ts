import { queryOptions } from "@tanstack/react-query";
import { requireCurrentUser } from "./firebase-auth";
import { apiJson, field, list, type Raw } from "./mt-api";
import { MAX_TEAM_SIZE } from "./team-rules";

export type TeamMember = {
  team_id: string;
  user_id: string;
  full_name: string;
  ra: string;
  role: string;
  joined_at: string;
};
export type ParticipantResult = {
  user_id: string;
  full_name: string;
  ra: string;
  in_team: boolean;
};
export const myTeamKey = (userId: string) => ["my-team", userId] as const;
export function belongsToTeam(t: Raw, uid: string) {
  return (
    field(t, "capitao") === uid ||
    (Array.isArray(t["integrantes"]) && t["integrantes"].includes(uid))
  );
}
export async function getMyApiTeam() {
  const user = await requireCurrentUser();
  const teams = list(await apiJson("/equipes"));
  return teams.find((t) => belongsToTeam(t, user.id)) ?? null;
}
export const myTeamQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: myTeamKey(userId),
    retry: false,
    queryFn: async (): Promise<TeamMember[]> => {
      const team = await getMyApiTeam();
      if (!team) return [];
      const teamId = field(team, "id");
      const rows = list(await apiJson(`/equipes/${encodeURIComponent(teamId)}/integrantes`));
      const captainId = field(team, "capitao");
      const members = rows.map((r) => ({
        team_id: teamId,
        user_id: field(r, "idGoogle", "user_id", "id"),
        full_name: field(r, "nome", "full_name"),
        ra: field(r, "ra"),
        role: field(r, "idGoogle", "user_id", "id") === captainId ? "captain" : "member",
        joined_at: "",
      }));
      if (!members.some((m) => m.user_id === captainId) && captainId === userId) {
        const me = await apiJson<{ profile: Raw | null }>("/auth/me");
        members.unshift({
          team_id: teamId,
          user_id: captainId,
          full_name: me.profile ? field(me.profile, "nome") : "Capitão",
          ra: me.profile ? field(me.profile, "ra") : "",
          role: "captain",
          joined_at: "",
        });
      }
      return members;
    },
  });
export const participantSearchQueryOptions = (q: string) =>
  queryOptions({
    queryKey: ["participant-search", q],
    enabled: q.trim().length >= 2,
    retry: false,
    queryFn: async (): Promise<ParticipantResult[]> => {
      const user = await requireCurrentUser();
      const [alunos, teams] = await Promise.all([apiJson("/alunos"), apiJson("/equipes")]);
      const term = q.trim().toLocaleLowerCase("pt-BR");
      return list(alunos)
        .filter(
          (a) =>
            field(a, "nome").toLocaleLowerCase("pt-BR").includes(term) ||
            field(a, "ra").includes(term),
        )
        .map((a) => {
          const uid = field(a, "idGoogle", "id");
          return {
            user_id: uid,
            full_name: field(a, "nome"),
            ra: field(a, "ra"),
            in_team: list(teams).some((t) => belongsToTeam(t, uid)),
          };
        })
        .filter((a) => a.user_id && a.user_id !== user.id);
    },
  });
/** Preserves approved-only creation: the API contract has no approval status yet. */
export async function createMyTeam() {
  throw new Error("CAPTAIN_NOT_APPROVED");
}
export async function addTeamMember(userId: string) {
  const me = await requireCurrentUser();
  const team = await getMyApiTeam();
  if (!team || field(team, "capitao") !== me.id) throw new Error("NOT_CAPTAIN");
  const ids = Array.isArray(team["integrantes"]) ? team["integrantes"] : [];
  const count = new Set([me.id, ...ids]).size;
  if (count >= MAX_TEAM_SIZE) throw new Error("TEAM_FULL");
  if (ids.includes(userId)) throw new Error("ALREADY_MEMBER");
  await apiJson(`/equipes/${encodeURIComponent(field(team, "id"))}/integrantes`, {
    method: "POST",
    body: { user_id: userId },
  });
}
/** README has no removal endpoint; PUT replaces a member, it does not remove one. */
export async function removeTeamMember(_userId: string) {
  throw new Error("A API ainda não permite remover integrantes.");
}
