import { requireTeamManager, requireVerifiedAdmin } from "./api-permissions";
import { requireCurrentUser } from "./firebase-auth";
import { MAX_TEAM_SIZE } from "./team-rules";
import { apiJson, field, list, type Raw } from "./mt-api";
import { queryOptions } from "@tanstack/react-query";

export const catalogs = [
  "alunos",
  "turmas",
  "professores",
  "eventos",
  "noticias",
  "largadas",
  "equipes",
  "inscricoes",
] as const;
export type Catalog = (typeof catalogs)[number];
export const catalogKey = (catalog: Catalog) => ["api-catalog", catalog] as const;
export const catalogQuery = (catalog: Catalog) =>
  queryOptions({
    queryKey: catalogKey(catalog),
    queryFn: () => {
      if (catalog === "alunos") requireVerifiedAdmin();
      return apiJson<Raw[]>(`/${catalog}`);
    },
    retry: false,
  });
export const recordQuery = (catalog: Catalog, id: string) =>
  queryOptions({
    queryKey: [...catalogKey(catalog), id],
    queryFn: async () => {
      if (catalog === "alunos") {
        const me = await requireCurrentUser();
        if (me.id !== id) requireVerifiedAdmin();
      }
      return apiJson<Raw>(`/${catalog}/${encodeURIComponent(id)}`);
    },
    retry: false,
  });
export const membersQuery = (id: string) =>
  queryOptions({
    queryKey: ["api-integrantes", id],
    queryFn: () => apiJson<Raw[]>(`/equipes/${encodeURIComponent(id)}/integrantes`),
    retry: false,
  });
export const startsByRoundQuery = (round: number) =>
  queryOptions({
    queryKey: ["api-largadas", "rodada", round],
    queryFn: () => apiJson<Raw[]>(`/largadas/rodada/${round}`),
    retry: false,
  });
export const startsByTeamQuery = (id: string) =>
  queryOptions({
    queryKey: ["api-largadas", "equipe", id],
    queryFn: () => apiJson<Raw[]>(`/largadas/equipe/${encodeURIComponent(id)}`),
    retry: false,
  });
async function validateMemberChange(id: string, uid: string, replacement?: string) {
  const [team, teams] = await Promise.all([requireTeamManager(id), apiJson<Raw[]>("/equipes")]);
  const captain = field(team, "capitao");
  const members = Array.isArray(team["integrantes"])
    ? team["integrantes"].map(String).map((s) => s.trim())
    : [];
  const ids = new Set([captain, ...members].filter(Boolean));
  if (ids.has(uid)) throw new Error("ALREADY_MEMBER");
  if (!replacement && ids.size >= MAX_TEAM_SIZE) throw new Error("TEAM_FULL");
  if (replacement === captain) throw new Error("IS_CAPTAIN");
  if (replacement && !ids.has(replacement))
    throw new Error("O participante não pertence a esta equipe.");
  if (
    list(teams).some(
      (t) =>
        field(t, "id") !== id &&
        (field(t, "capitao") === uid ||
          (Array.isArray(t["integrantes"]) && t["integrantes"].includes(uid))),
    )
  )
    throw new Error("ALREADY_IN_TEAM");
}
export async function addMember(id: string, user_id: string) {
  await validateMemberChange(id, user_id);
  return apiJson(`/equipes/${encodeURIComponent(id)}/integrantes`, {
    method: "POST",
    body: { user_id },
  });
}
export async function replaceMember(id: string, previous: string, user_id: string) {
  await validateMemberChange(id, user_id, previous);
  return apiJson(`/equipes/${encodeURIComponent(id)}/integrantes/${encodeURIComponent(previous)}`, {
    method: "PUT",
    body: { user_id },
  });
}
export async function createRegistration(event_id: string, team_id: string) {
  if (!event_id || !team_id) throw new Error("Selecione o evento e a equipe.");
  await requireTeamManager(team_id);
  return apiJson<Raw>("/inscricoes", { method: "POST", body: { event_id, team_id } });
}
export const createRecord = (catalog: Catalog, body: Raw) => {
  if (catalog === "equipes") throw new Error("CAPTAIN_NOT_APPROVED");
  if (catalog === "noticias" || catalog === "largadas") requireVerifiedAdmin();
  if (catalog === "inscricoes")
    return createRegistration(field(body, "event_id"), field(body, "team_id"));
  if (catalog !== "alunos") throw new Error("Esta criação não é disponibilizada pela API.");
  return requireCurrentUser().then(() => apiJson<Raw>(`/${catalog}`, { method: "POST", body }));
};
export const updateRecord = (catalog: Catalog, id: string, body: Raw) => {
  if (catalog === "inscricoes")
    throw new Error("A API ainda não permite confirmar presença nas inscrições.");
  if (catalog !== "alunos" && catalog !== "equipes")
    throw new Error("Esta edição não é disponibilizada pela API.");
  return (async () => {
    if (catalog === "equipes") {
      await requireTeamManager(id);
      if ("capitao" in body) requireVerifiedAdmin();
    } else {
      const me = await requireCurrentUser();
      if (me.id !== id) requireVerifiedAdmin();
    }
    return apiJson<Raw>(`/${catalog}/${encodeURIComponent(id)}`, { method: "PUT", body });
  })();
};
