import { apiJson, type Raw } from "./mt-api";
import { queryOptions } from "@tanstack/react-query";

export const catalogs = ["alunos", "turmas", "professores", "eventos", "noticias", "largadas", "equipes", "inscricoes"] as const;
export type Catalog = typeof catalogs[number];
export const catalogKey = (catalog: Catalog) => ["api-catalog", catalog] as const;
export const catalogQuery = (catalog: Catalog) => queryOptions({ queryKey: catalogKey(catalog), queryFn: () => apiJson<Raw[]>(`/${catalog}`), retry: false });
export const recordQuery = (catalog: Catalog, id: string) => queryOptions({ queryKey: [...catalogKey(catalog), id], queryFn: () => apiJson<Raw>(`/${catalog}/${encodeURIComponent(id)}`), retry: false });
export const membersQuery = (id: string) => queryOptions({ queryKey: ["api-integrantes", id], queryFn: () => apiJson<Raw[]>(`/equipes/${encodeURIComponent(id)}/integrantes`), retry: false });
export const startsByRoundQuery = (round: number) => queryOptions({ queryKey: ["api-largadas", "rodada", round], queryFn: () => apiJson<Raw[]>(`/largadas/rodada/${round}`), retry: false });
export const startsByTeamQuery = (id: string) => queryOptions({ queryKey: ["api-largadas", "equipe", id], queryFn: () => apiJson<Raw[]>(`/largadas/equipe/${encodeURIComponent(id)}`), retry: false });
export const addMember = (id: string, user_id: string) => apiJson(`/equipes/${encodeURIComponent(id)}/integrantes`, { method: "POST", body: { user_id } });
export const replaceMember = (id: string, previous: string, user_id: string) => apiJson(`/equipes/${encodeURIComponent(id)}/integrantes/${encodeURIComponent(previous)}`, { method: "PUT", body: { user_id } });
export const createRecord = (catalog: Catalog, body: Raw) => {
  if (catalog === "equipes") throw new Error("CAPTAIN_NOT_APPROVED");
  return apiJson<Raw>(`/${catalog}`, { method: "POST", body });
};
export const updateRecord = (catalog: Catalog, id: string, body: Raw) => {
  if (catalog === "inscricoes") throw new Error("A API ainda não permite confirmar presença nas inscrições.");
  return apiJson<Raw>(`/${catalog}/${encodeURIComponent(id)}`, { method: "PUT", body });
};
