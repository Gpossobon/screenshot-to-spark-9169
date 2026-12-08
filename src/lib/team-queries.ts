import { queryOptions } from "@tanstack/react-query";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { fbDb } from "@/integrations/firebase/client";
import { requireCurrentUser } from "./firebase-auth";
import {
  findFirestoreRow,
  getFirestoreRow,
  listFirestoreRows,
  updateFirestoreRow,
} from "./firestore-data";
import { addMember, replaceMember } from "./api-endpoints";
import { field, type Raw } from "./mt-api";
import { teamCaptainId } from "./team-rules";

export type TeamMember = {
  team_id: string;
  user_id: string;
  full_name: string;
  ra: string;
  role: string;
  joined_at: string;
};
export const myTeamKey = (userId: string) => ["my-team", userId] as const;
export function belongsToTeam(t: Raw, uid: string) {
  const captain = teamCaptainId(t);
  const members = t["integrantes"] ?? t["membros"] ?? t["members"] ?? t["memberIds"];
  return (
    captain === uid ||
    (Array.isArray(members) &&
      members.some((m) =>
        typeof m === "string"
          ? m === uid
          : field(m as Raw, "idGoogle", "user_id", "uid", "id") === uid,
      ))
  );
}
export async function getMyApiTeam() {
  const user = await requireCurrentUser();
  const teams = await listFirestoreRows("equipes");
  return teams.find((team) => belongsToTeam(team as Raw, user.id)) ?? null;
}
export const myTeamDetailsQuery = (uid: string) =>
  queryOptions({ queryKey: ["my-team-details", uid], queryFn: getMyApiTeam, retry: false });
export const myTeamQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: myTeamKey(userId),
    retry: false,
    queryFn: async (): Promise<TeamMember[]> => {
      const user = await requireCurrentUser();
      if (user.id !== userId) throw new Error("NOT_AUTHORIZED");
      const team = await getMyApiTeam();
      if (!team) return [];
      const teamId = field(team as Raw, "id");
      const captainId = teamCaptainId(team);
      const values = team["integrantes"] ?? team["membros"] ?? team["members"] ?? team["memberIds"];
      const memberRecords = new Map<string, Raw>();
      const captainValue = team["capitao"] ?? team["captain"] ?? team["captainId"];
      if (captainValue && typeof captainValue === "object") {
        const captainRecord = captainValue as Raw;
        memberRecords.set(teamCaptainId({ capitao: captainRecord }), captainRecord);
      }
      if (Array.isArray(values)) {
        for (const value of values) {
          if (value && typeof value === "object") {
            const member = value as Raw;
            const memberId = field(member, "idGoogle", "user_id", "uid", "id");
            if (memberId) memberRecords.set(memberId, member);
          }
        }
      }
      const ids = [
        ...new Set(
          [
            captainId,
            ...(Array.isArray(values)
              ? values.map((m) =>
                  typeof m === "string" ? m : field(m as Raw, "idGoogle", "user_id", "uid", "id"),
                )
              : []),
          ].filter(Boolean),
        ),
      ];
      return Promise.all(
        ids.map(async (id) => {
          const profile =
            id === userId
              ? ((await getFirestoreRow("alunos", id)) ??
                (await findFirestoreRow("alunos", "idGoogle", id)) ??
                (await findFirestoreRow("alunos", "uid", id)))
              : null;
          return {
            team_id: teamId,
            user_id: id,
            full_name:
              field(memberRecords.get(id) ?? {}, "nome", "full_name", "name") ||
              field((profile ?? {}) as Raw, "nome", "full_name") ||
              (id === userId ? user.user_metadata.full_name || user.email : "Integrante"),
            ra: field(memberRecords.get(id) ?? {}, "ra") || field((profile ?? {}) as Raw, "ra"),
            role: id === captainId ? "captain" : "member",
            joined_at: "",
          };
        }),
      );
    },
  });
export async function createMyTeam() {
  const user = await requireCurrentUser();
  const request = await getDoc(doc(fbDb(), "captainRequests", user.id));
  const status = request.data()?.["status"];
  if (status !== "approved") throw new Error("CAPTAIN_NOT_APPROVED");
  const profile = await getFirestoreRow("alunos", user.id);
  const team = {
    captainId: user.id,
    memberIds: [user.id],
    nome:
      field((profile ?? {}) as Raw, "equipe", "nomeEquipe") ||
      user.user_metadata.full_name ||
      user.email,
  };
  await setDoc(doc(fbDb(), "equipes", user.id), team);
}
export async function addTeamMember(userId: string) {
  const team = await getMyApiTeam();
  if (!team) throw new Error("NOT_CAPTAIN");
  await addMember(field(team as Raw, "id"), userId);
}
export async function replaceTeamMember(previous: string, userId: string) {
  const team = await getMyApiTeam();
  if (!team) throw new Error("NOT_CAPTAIN");
  await replaceMember(field(team as Raw, "id"), previous, userId);
}
export async function removeTeamMember(userId: string) {
  const team = await getMyApiTeam();
  if (!team) throw new Error("NOT_CAPTAIN");
  const captain = teamCaptainId(team);
  if (captain === userId) throw new Error("IS_CAPTAIN");
  const key =
    ["integrantes", "membros", "members", "memberIds"].find((k) => Array.isArray(team[k])) ??
    "memberIds";
  const members = team[key] as unknown[];
  await updateFirestoreRow("equipes", field(team as Raw, "id"), {
    [key]: members.filter((m) =>
      typeof m === "string"
        ? m !== userId
        : field(m as Raw, "idGoogle", "user_id", "uid", "id") !== userId,
    ),
  });
}
