import { queryOptions } from "@tanstack/react-query";
import { apiJson, field, type Raw } from "./mt-api";
import type { AcademicProfileInput } from "./academic-profile";

export const academicProfileKey = (userId: string) => ["academic-profile", userId] as const;
export type AcademicProfileRow = { full_name: string; ra: string; campus: string; turma: string };
export function mapAcademicProfile(d: Raw): AcademicProfileRow {
  return {
    full_name: field(d, "nome"),
    ra: field(d, "ra"),
    campus: field(d, "campus"),
    turma: field(d, "turma"),
  };
}
export const academicProfileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: academicProfileKey(userId),
    queryFn: async (): Promise<AcademicProfileRow | null> => {
      const data = await apiJson<{ user: { uid: string }; profile: Raw | null }>("/auth/me");
      if (data.user.uid !== userId) throw new Error("NOT_AUTHENTICATED");
      return data.profile ? mapAcademicProfile(data.profile) : null;
    },
    retry: false,
  });
export async function saveAcademicProfile(userId: string, values: AcademicProfileInput) {
  const data = await apiJson<{ user: { uid: string }; profile: Raw | null }>("/auth/me");
  if (data.user.uid !== userId) throw new Error("NOT_AUTHENTICATED");
  const saved = await apiJson<Raw>(
    data.profile ? `/alunos/${encodeURIComponent(userId)}` : "/alunos",
    {
      method: data.profile ? "PUT" : "POST",
      body: { nome: values.full_name, ra: values.ra, campus: values.campus, turma: values.turma },
    },
  );
  return mapAcademicProfile(saved);
}
